# Apps Script — backend du formulaire de signalement

Code du projet Apps Script lié au Google Sheet des signalements de `droitauvelo.nc/signaler`.

| Fichier | Rôle |
|---|---|
| `Code.js` | `doPost` : reçoit le signalement (via le Cloudflare Worker), enregistre la photo sur Drive et ajoute une ligne dans le Sheet |
| `Notification.js` | `onEditTrigger` (déclencheur installable) : sur changement de la colonne « Etat », mail au cycliste, brouillon Allo Mairie, archivage des signalements résolus |
| `appsscript.json` | Manifeste du projet |

## Configuration (non versionnée)

Aucun identifiant n'est stocké dans le code. Dans l'éditeur Apps Script :
**Paramètres du projet → Propriétés du script**, définir :

| Propriété | Contenu |
|---|---|
| `SHEET_ID` | ID du Google Sheet des signalements |
| `PHOTOS_FOLDER_ID` | ID du dossier Drive où sont stockées les photos |
| `ALLO_MAIRIE_BCC` | (optionnel) adresses en copie cachée des brouillons Allo Mairie, séparées par des virgules |

> ⚠️ Définir ces propriétés **avant** de pousser cette version : sans elles, `doPost` renvoie une erreur.

## Synchroniser avec Google

Avec [clasp](https://github.com/google/clasp), depuis ce dossier :

```sh
cp .clasp.json.example .clasp.json   # puis renseigner l'ID du script (Paramètres du projet)
npx @google/clasp login              # avec le compte propriétaire du Sheet
npx @google/clasp pull               # récupérer la version en ligne
npx @google/clasp push               # envoyer les modifications locales
```

> `clasp push` remplace le code en ligne : le déclencheur `onEditTrigger` utilise
> immédiatement la nouvelle version. Les déploiements web app pointent vers des
> versions figées : il faut créer une nouvelle version et mettre à jour le
> déploiement appelé par le Worker pour qu'une modification de `doPost` soit prise en compte.
