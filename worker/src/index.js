/**
 * Relais entre le formulaire droitauvelo.nc/signaler et l'Apps Script qui
 * enregistre les signalements. Voir README.md.
 */

// Une photo encodée en base64 pèse environ 4/3 de sa taille d'origine : 20 Mio ≈ photo de 15 Mio
const MAX_BODY_BYTES = 20 * 1024 * 1024;
const APPS_SCRIPT_TIMEOUT_MS = 60_000;
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SITEVERIFY_TIMEOUT_MS = 10_000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const allowedOrigins = (env.ALLOWED_ORIGINS || "").split(",").map((value) => value.trim());
    if (!origin || !allowedOrigins.includes(origin)) {
      return reply(403, "Origine non autorisée");
    }

    const cors = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Turnstile-Token",
      Vary: "Origin",
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply(405, "Méthode non autorisée", { ...cors, Allow: "POST, OPTIONS" });
    if (Number(request.headers.get("Content-Length")) > MAX_BODY_BYTES) return reply(413, "Photo trop lourde", cors);

    // Le corps n'est volontairement pas décodé : analyser le JSON d'une grosse photo
    // risquerait de dépasser les 10 ms de CPU de l'offre gratuite.
    const body = await request.arrayBuffer();
    if (body.byteLength === 0) return reply(400, "Signalement vide", cors);
    if (body.byteLength > MAX_BODY_BYTES) return reply(413, "Photo trop lourde", cors);

    // Sans secret, la vérification anti-robot est désactivée
    if (env.TURNSTILE_SECRET && !(await isHuman(env.TURNSTILE_SECRET, request.headers.get("X-Turnstile-Token")))) {
      return reply(403, "La vérification anti-robot a échoué", cors);
    }

    try {
      await saveReport(env.APPS_SCRIPT_URL, body);
    } catch (error) {
      console.error("Signalement non enregistré :", error.message);
      return reply(502, "Le signalement n'a pas pu être enregistré", cors);
    }
    return reply(200, null, cors);
  },
};

/** Vérifie le jeton Turnstile ; en cas de panne de la vérification, l'envoi est refusé. */
async function isHuman(secret, token) {
  if (!token) return false;
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
    });
    const result = await response.json();
    if (!result.success) console.warn("Jeton Turnstile refusé :", result["error-codes"]);
    return result.success === true;
  } catch (error) {
    console.error("Vérification Turnstile impossible :", error.message);
    return false;
  }
}

/** Transmet le signalement et lève une erreur si l'Apps Script ne confirme pas l'enregistrement. */
async function saveReport(url, body) {
  if (!url) throw new Error("secret APPS_SCRIPT_URL manquant");

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    signal: AbortSignal.timeout(APPS_SCRIPT_TIMEOUT_MS),
  });

  // Apps Script répond 200 même en cas d'erreur, parfois avec une page HTML : seul le JSON fait foi
  const text = await response.text();
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    throw new Error(`réponse inattendue de l'Apps Script (HTTP ${response.status})`);
  }
  if (result?.status !== "success") throw new Error(`erreur de l'Apps Script : ${result?.message}`);
}

function reply(status, message, headers = {}) {
  const body = message ? { status: "error", message } : { status: "success" };
  return Response.json(body, { status, headers });
}
