# Worker — relais du formulaire de signalement

Reçoit les signalements de `droitauvelo.nc/signaler` et les transmet à l'Apps Script
(voir `../apps-script`), qui les enregistre dans le Google Sheet.

- N'accepte que les requêtes venant de `ALLOWED_ORIGINS` (`wrangler.jsonc`). Cela bloque les
  autres sites web, **pas** un robot qui falsifie l'en-tête `Origin` : ce n'est pas un anti-spam.
- Vérifie que l'envoi vient d'un humain avec [Turnstile](https://developers.cloudflare.com/turnstile/),
  si `TURNSTILE_SECRET` est défini. Sans ce secret, aucun contrôle anti-robot n'est fait.
- Refuse les envois de plus de 20 Mio (photo d'environ 15 Mio).
- Ne répond « succès » que si l'Apps Script confirme l'enregistrement.

## Déploiement

Un push sur `main` qui modifie `worker/` lance les tests puis le déploiement
(`.github/workflows/worker.yml`). Secrets GitHub Actions nécessaires :

| Secret | Contenu |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Token avec la seule permission « Workers Scripts : Edit », limité au compte de l'asso |
| `CLOUDFLARE_ACCOUNT_ID` | Identifiant du compte Cloudflare |
| `APPS_SCRIPT_URL` | URL `/exec` d'un déploiement Apps Script accessible à « Tout le monde » |
| `TURNSTILE_SECRET` | Clé secrète du widget Turnstile. La clé publique est dans le repo `siteweb` (`config/_default/params.toml`) |

`APPS_SCRIPT_URL` et `TURNSTILE_SECRET` sont copiés dans les secrets du Worker à chaque déploiement :
les modifier dans GitHub, puis relancer le workflow. Supprimer `TURNSTILE_SECRET` dans GitHub ne désactive
pas la vérification : il faut aussi le supprimer dans Cloudflare.

## Développement

```sh
npm ci
npm test
```

`npm run dev` lance le Worker en local. Il lit `APPS_SCRIPT_URL` dans `.dev.vars` (non versionné) :
avec l'URL de production, les essais écrivent dans le vrai Sheet.
