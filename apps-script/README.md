# Apps Script — backend du formulaire de signalement

Code du projet Apps Script lié au Google Sheet `droitauvelo.nc/signaler`
(compte propriétaire : `signaler.droitauvelonc@gmail.com`).

| Fichier | Rôle |
|---|---|
| `Code.js` | `doPost` : reçoit le signalement (via le Cloudflare Worker), enregistre la photo sur Drive et ajoute une ligne dans le Sheet |
| `Notification.js` | `onEditTrigger` (déclencheur installable) : sur changement de la colonne « Etat », mail au cycliste, brouillon Allo Mairie, archivage des signalements résolus |
| `appsscript.json` | Manifeste du projet |

## Synchroniser avec Google

Avec [clasp](https://github.com/google/clasp), depuis ce dossier :

```sh
npx @google/clasp login      # avec le compte signaler.droitauvelonc@gmail.com
npx @google/clasp pull       # récupérer la version en ligne
npx @google/clasp push       # envoyer les modifications locales
```

> `clasp push` remplace le code en ligne. Les déploiements web app existants
> pointent vers des versions figées : il faut créer une nouvelle version et mettre
> à jour le déploiement utilisé par le Worker pour qu'une modification de `doPost`
> soit prise en compte.
