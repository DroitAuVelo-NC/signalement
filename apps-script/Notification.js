  /**
 * Fonction déclenchée à chaque modification dans la feuille de calcul.
 * Note : Pour envoyer des emails, il faudra configurer un "Déclencheur installable".
 */
function onEditTrigger(e) {
  const range = e.range;
  const sheet = range.getSheet();
  const spreadsheet = e.source;
  
  // --- CONFIGURATION ---
  const NOM_FEUILLE_SOURCE = "data_signaler"; // Nom de la feuille principale
  const NOM_FEUILLE_CIBLE = "Archives";  // Nom de la feuille où déplacer la ligne
  const COLONNE_DATE = 9;               // Numéro de la colonne "état" (ex: B = 2, K)
  const COLONNE_LIEU = 10;               // Numéro de la colonne "état" (ex: B = 2, K)
  const COLONNE_ETAT = 11;               // Numéro de la colonne "état" (ex: B = 2, K)
  const COLONNE_PHOTO = 6;              // Numéro de la colonne "email" (ex: A = 1, G)
  const COLONNE_EMAIL = 7;              // Numéro de la colonne "email" (ex: A = 1, G)
  const COLONNE_DESCRIPTION = 5;
  const COLONNE_PREVENIR = 8;              // Numéro de la colonne "souhaite être informé"
  const VALEUR_DECLENCHEUR = "Résolu"; // L'état qui déclenche le déplacement
  // ---------------------

  // 1. Vérifier si on est sur la bonne feuille et la bonne colonne
  if (sheet.getName() === NOM_FEUILLE_SOURCE && range.getColumn() === COLONNE_ETAT) {
    const statut = range.getValue();
    console.log("Le statut de la demande : " + statut);
    const ligne = range.getRow();
    const emailContact = sheet.getRange(ligne, COLONNE_EMAIL).getValue();
    const descriptUsager = sheet.getRange(ligne, COLONNE_DESCRIPTION).getValue();
    const dateSign = sheet.getRange(ligne, COLONNE_DATE).getValue();
    const lieu = sheet.getRange(ligne, COLONNE_LIEU).getValue();
    const photo = sheet.getRange(ligne, COLONNE_PHOTO).getValue();
    let corps = "";

    if (sheet.getRange(ligne, COLONNE_PREVENIR).getValue()) {
      console.log("Si état résolu, le cycliste a demandé d'être prévenu, on teste le statut de la demande : " + statut);
      switch (statut)  {
            case "A prendre en compte":
              corps = "Bonjour,\n\nVous avez fait un signalement sur le formulaire Droit Au Vélo NC, et on vous en remercie.\n\nNous vous informons que nous allons la prendre en compte.";
              envoyerEmailNotification(emailContact, statut, corps, descriptUsager);
              break;
            case "En cours":
              corps = "Bonjour,\n\nVous avez fait un signalement sur le formulaire Droit Au Vélo NC, et on vous en remercie.\n\nNous vous informons que votre signalement est en cours de traitement par les personnes compétentes.";
              envoyerEmailNotification(emailContact, statut, corps, descriptUsager);
              break;
            case "Attente retour":
                corps = "Bonjour,\n\nVous avez fait un signalement sur le formulaire Droit Au Vélo NC, et on vous en remercie.\n\nNous vous informons que votre signalement est attente d'un retour des personnes compétentes.";
              envoyerEmailNotification(emailContact, statut, corps, descriptUsager);
                break; 
            default:
                break;
        }
    }
    
    // Allo Mairie
    if (statut === "Allo Mairie") {
      // 3. Envoyer l'email à Allo Mairie
      corps = `Bonjour,\n\nNous venons vers vous suite à un signalement fait par un cycliste sur le formulaire Droit Au Vélo NC.\n\nVoici ci-dessous le problème signalé sur le réseau routier de la ville de Nouméa pour les cyclistes.`;
      console.log("On va créer un brouillon : " + corps);
      creerEmailActeurPub(corps, descriptUsager, lieu, dateSign, photo);
    }

    // 2. Si le nouveau statut correspond à notre valeur cible - cas résolu, on archive
    if (statut === VALEUR_DECLENCHEUR) {
      const cibleSheet = spreadsheet.getSheetByName(NOM_FEUILLE_CIBLE);
      const donneesLigne = sheet.getRange(ligne, 1, 1, sheet.getLastColumn()).getValues();
      console.log("Si état résolu, colonne prévenir : " + sheet.getRange(ligne, COLONNE_PREVENIR).getValue());

      // 3. Envoyer l'email au contact
      if (sheet.getRange(ligne, COLONNE_PREVENIR).getValue()) {
        corps = `Bonjour,\n\nVous avez fait un signalement sur le formulaire Droit Au Vélo NC, et on vous en remercie.\n\nNous vous informons que l'état de votre signalement a changé.`;
        envoyerEmailNotification(emailContact, statut, corps, descriptUsager);
      }

      // 4. Copier la ligne vers la feuille cible
      cibleSheet.appendRow(donneesLigne[0]);

      // 5. Supprimer la ligne de la feuille d'origine
      sheet.deleteRow(ligne);
    }
  }
}

/**
 * Fonction pour envoyer l'email
 */
function envoyerEmailNotification(destinataire, nouveauStatut, messageClef, descript) {
  const sujet = "Mise à jour de votre signalement - Droit au Vélo NC";
  const contenu = messageClef + `\n\nDescription de votre signalement : ${descript}.\n\nNouveau statut : ${nouveauStatut}.\n\nCordialement,\nL'équipe Droit Au Vélo NC\nLien vers la carte des signalements : http://u.osmfr.org/m/1128154/\nLe formulaire : https://droitauvelo.nc/signaler/`;
  
  try {
    MailApp.sendEmail(destinataire, sujet, contenu);
    console.log("Email envoyé à " + destinataire);
  } catch (error) {
    console.error("Erreur lors de l'envoi de l'email : " + error.message);
  }
}

/**
 * Fonction pour notifier autorité par mail
 */
function creerEmailActeurPub(messageClef, descript, emplacement, dateDuSign, photoPj) {
  const sujet = "Signalement cycliste - Nouméa - Droit au Vélo NC";
  let pjJointe = "";
  
  if (photoPj === "none") {
    console.log("Pas de photo");
    pjJointe = "---";
  } else {
    console.log("On joint le lien vers la photo");
    pjJointe = `\n\nVoir la photo prise par le cycliste : ${photoPj}`;
  }
  const contenu = messageClef + `\n\nDescription du signalement par le cycliste : ${descript}.\n\nLieu du signalement : ${emplacement}.\n\nDate du signalement : ${dateDuSign}.${pjJointe}\n\nMerci pour la prise en compte.\n\nCordialement,\nL'équipe Droit Au Vélo NC\nhttps://droitauvelo.nc\n\nPour vous aider à améliorer les déplacements à vélo qui sont en croissance forte, une carte avec tous les signalements cyclistes actualisés : http://u.osmfr.org/m/1128154/`;
  
  try {
    // changer destinataire - allo.mairie@ville-noumea.nc
    // Copie cachée configurée dans les propriétés du script (ALLO_MAIRIE_BCC, adresses séparées par des virgules)
    const bcc = PropertiesService.getScriptProperties().getProperty("ALLO_MAIRIE_BCC") || "";
    GmailApp.createDraft('allo.mairie@ville-noumea.nc', sujet, contenu, bcc ? { bcc: bcc } : {});
    console.log("Créer Draft " + sujet);
  } catch (error) {
    console.error("Erreur lors de l'envoi de l'email : " + error.message);
  }
}