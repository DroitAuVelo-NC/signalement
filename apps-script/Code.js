function doPost(e) {
  var folderId = "1em8aDrHcWLW3SoMaDIyV5K3fG6itFbIY"; // Remplacez par l'ID de votre dossier
  var sheetId = "1VgpK5WnfHnC43DLVSBNW6IqE582BjVBPPbURCNaNSBw"; // Remplacez par l'ID de votre feuille Google

  try {
      var params = JSON.parse(e.postData.contents);
      var fileUrl = 'none';
      if(params.file != null){
        var blob = Utilities.newBlob(Utilities.base64Decode(params.file), params.fileType, params.fileName);
        
        var folder = DriveApp.getFolderById(folderId);
        var file = folder.createFile(blob);
        fileUrl = file.getUrl();
      }

      var sheet = SpreadsheetApp.openById(sheetId).getActiveSheet();
      sheet.appendRow([params.type_signalement, params.subSelect, params.latitude, params.longitude, params.description, fileUrl, params.email, params.keepmeupdate, new Date()]);

      var response = { status: "success", fileUrl: fileUrl };

      return ContentService.createTextOutput(JSON.stringify(response))
                .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
        return ContentService.createTextOutput(JSON.stringify({ status: "error", message: error.toString() }))
            .setMimeType(ContentService.MimeType.JSON);
  }
}