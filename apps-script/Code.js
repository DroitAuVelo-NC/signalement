/**
 * Configuration lue dans les propriétés du script (Paramètres du projet → Propriétés du script),
 * pour ne pas versionner d'identifiants. Voir README.md.
 */
function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  const config = {
    sheetId: props.getProperty("SHEET_ID"),
    folderId: props.getProperty("PHOTOS_FOLDER_ID"),
  };
  if (!config.sheetId || !config.folderId) {
    throw new Error("Propriétés du script manquantes : SHEET_ID et PHOTOS_FOLDER_ID");
  }
  return config;
}

function doPost(e) {
  try {
      var config = getConfig_();
      var params = JSON.parse(e.postData.contents);
      var fileUrl = 'none';
      if(params.file != null){
        var blob = Utilities.newBlob(Utilities.base64Decode(params.file), params.fileType, params.fileName);

        var folder = DriveApp.getFolderById(config.folderId);
        var file = folder.createFile(blob);
        fileUrl = file.getUrl();
      }

      var sheet = SpreadsheetApp.openById(config.sheetId).getActiveSheet();
      sheet.appendRow([params.type_signalement, params.subSelect, params.latitude, params.longitude, params.description, fileUrl, params.email, params.keepmeupdate, new Date()]);

      var response = { status: "success", fileUrl: fileUrl };

      return ContentService.createTextOutput(JSON.stringify(response))
                .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
        return ContentService.createTextOutput(JSON.stringify({ status: "error", message: error.toString() }))
            .setMimeType(ContentService.MimeType.JSON);
  }
}
