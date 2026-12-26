// Google Apps Script: sends the portal's emails from the Gmail account that owns this script.
// Used by 05_status_emails.sql. Deploy as a web app: execute as "Me", access "Anyone".
// SECRET must be the same value given to private.set_mail in the database.
const SECRET = "PUT-A-LONG-RANDOM-SECRET-HERE";

function doPost(e) {
  const mail = JSON.parse(e.postData.contents);
  if (SECRET.length < 32 || SECRET.startsWith("PUT-") || mail.secret !== SECRET) {
    return ContentService.createTextOutput("denied");
  }
  MailApp.sendEmail({ to: mail.to, subject: mail.subject, htmlBody: mail.html, name: mail.sender });
  return ContentService.createTextOutput("sent");
}

// Run once from the editor to allow sending; it shows how many emails are left today.
function authorize() {
  Logger.log("Emails left today: " + MailApp.getRemainingDailyQuota());
}
