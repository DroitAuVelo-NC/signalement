import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import worker from "../src/index.js";

const MAX_BODY_BYTES = 20 * 1024 * 1024;
const ORIGIN = "https://droitauvelo.nc";
const env = { ALLOWED_ORIGINS: ORIGIN, APPS_SCRIPT_URL: "https://script.example/exec" };
let upstream;

function send({ method = "POST", origin = ORIGIN, body = '{"description":"trou"}', headers = {}, bindings = env } = {}) {
  const request = new Request("https://worker.example/", {
    method,
    headers: { ...(origin && { Origin: origin }), ...headers },
    body: method === "POST" ? body : undefined,
  });
  return worker.fetch(request, bindings);
}

beforeEach(() => {
  mock.method(console, "error", () => {});
  upstream = mock.method(globalThis, "fetch", async () => Response.json({ status: "success", fileUrl: "https://drive.example/x" }));
});
afterEach(() => mock.restoreAll());

test("transmet le corps tel quel et confirme sans divulguer le lien Drive", async () => {
  const response = await send();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "success" });
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  const [url, options] = upstream.mock.calls[0].arguments;
  assert.equal(url, env.APPS_SCRIPT_URL);
  assert.equal(new TextDecoder().decode(options.body), '{"description":"trou"}');
});

test("répond au preflight CORS sans appeler l'Apps Script", async () => {
  const response = await send({ method: "OPTIONS" });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Headers"), "Content-Type, X-Turnstile-Token");
  assert.equal(upstream.mock.callCount(), 0);
});

test("refuse les origines absentes ou inconnues", async () => {
  for (const origin of [null, "https://exemple.com", "https://droitauvelo.nc.exemple.com"]) {
    assert.equal((await send({ origin })).status, 403);
  }
  assert.equal(upstream.mock.callCount(), 0);
});

test("refuse les autres méthodes", async () => {
  assert.equal((await send({ method: "GET" })).status, 405);
});

test("refuse un corps vide ou trop lourd, annoncé ou réel", async () => {
  assert.equal((await send({ body: "" })).status, 400);
  assert.equal((await send({ headers: { "Content-Length": String(MAX_BODY_BYTES + 1) } })).status, 413);
  assert.equal((await send({ body: new Uint8Array(MAX_BODY_BYTES + 1) })).status, 413);
  assert.equal(upstream.mock.callCount(), 0);
});

test("signale un échec quand l'Apps Script ne confirme pas", async () => {
  const failures = [
    async () => Response.json({ status: "error", message: "id interne" }),
    async () => new Response("<html>Connexion</html>"),
    async () => Response.json(null),
    async () => { throw new Error("réseau"); },
  ];
  for (const failure of failures) {
    upstream.mock.mockImplementation(failure);
    const response = await send();
    assert.equal(response.status, 502);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
    assert.doesNotMatch(await response.text(), /id interne/);
  }
});

test("avec Turnstile, n'enregistre que si le jeton est validé", async () => {
  const bindings = { ...env, TURNSTILE_SECRET: "secret" };
  const headers = { "X-Turnstile-Token": "jeton" };
  const cases = [
    { headers: {}, siteverify: { success: true }, status: 403, saved: false },
    { headers, siteverify: { success: false, "error-codes": ["timeout-or-duplicate"] }, status: 403, saved: false },
    { headers, siteverify: null, status: 403, saved: false },
    { headers, siteverify: { success: true }, status: 200, saved: true },
  ];
  mock.method(console, "warn", () => {});
  for (const { headers, siteverify, status, saved } of cases) {
    const urls = [];
    upstream.mock.mockImplementation(async (url, options) => {
      urls.push(url);
      if (url === env.APPS_SCRIPT_URL) return Response.json({ status: "success" });
      assert.deepEqual(JSON.parse(options.body), { secret: "secret", response: "jeton" });
      return Response.json(siteverify);
    });
    assert.equal((await send({ bindings, headers })).status, status);
    assert.equal(urls.includes(env.APPS_SCRIPT_URL), saved);
  }
});

test("signale un échec si le secret manque", async () => {
  assert.equal((await send({ bindings: { ALLOWED_ORIGINS: ORIGIN } })).status, 502);
  assert.equal(upstream.mock.callCount(), 0);
});
