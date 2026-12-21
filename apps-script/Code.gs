/**
 * Krum Fire Department FTEP - email sender (Google Apps Script web app).
 *
 * Deploy this from the krumfiredepartment@gmail.com Google account. The FTEP app POSTs
 * { idToken, to: [emails], subject, html, text } and this script sends the email with MailApp.
 *
 * Abuse protection:
 *  - The caller must send a valid Firebase ID token (i.e. be signed in to the FTEP app).
 *  - Every recipient must be a registered FTEP user (has a profile in Firestore).
 *  - At most 10 recipients per message, and the subject is always prefixed "[KFD FTEP]".
 *
 * Script properties (Project Settings > Script properties):
 *   FIREBASE_API_KEY     the app's Firebase Web API key
 *   FIREBASE_PROJECT_ID  the Firebase project ID
 */

var MAX_RECIPIENTS = 10;

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    var apiKey = props.getProperty('FIREBASE_API_KEY');
    var projectId = props.getProperty('FIREBASE_PROJECT_ID');
    if (!apiKey || !projectId) return reply_({ ok: false, error: 'Script properties not set' });

    if (!req.idToken || !verifyToken_(req.idToken, apiKey)) return reply_({ ok: false, error: 'Not signed in' });

    var to = (req.to || []).map(function (x) { return String(x).trim().toLowerCase(); }).filter(String);
    if (!to.length || to.length > MAX_RECIPIENTS) return reply_({ ok: false, error: 'Bad recipients' });
    for (var i = 0; i < to.length; i++) {
      if (!isRegistered_(to[i], req.idToken, projectId)) return reply_({ ok: false, error: 'Recipient is not a registered user' });
    }

    MailApp.sendEmail({
      to: to.join(','),
      subject: '[KFD FTEP] ' + String(req.subject || '').slice(0, 200),
      htmlBody: String(req.html || ''),
      body: String(req.text || ''),
      name: 'Krum Fire Department FTEP',
    });
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: String(err) });
  }
}

// Simple check that the web app is deployed and can reach this script.
function doGet() {
  return reply_({ ok: true, service: 'KFD FTEP email', quotaRemaining: MailApp.getRemainingDailyQuota() });
}

// Valid Firebase ID token? (Firebase Auth REST "lookup" returns the user for a valid token.)
function verifyToken_(idToken, apiKey) {
  var res = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(apiKey), {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ idToken: idToken }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) return false;
  var body = JSON.parse(res.getContentText());
  return !!(body.users && body.users.length);
}

// Is there a profile with this email? Queried as the calling user, so Firestore rules apply.
function isRegistered_(email, idToken, projectId) {
  var url = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(projectId) + '/databases/(default)/documents:runQuery';
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + idToken },
    payload: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'profiles' }],
        where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } },
        limit: 1,
      },
    }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) return false;
  var rows = JSON.parse(res.getContentText());
  return rows.some(function (r) { return !!r.document; });
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Run once from the editor to grant permissions and send yourself a test email.
function testSend() {
  MailApp.sendEmail(Session.getActiveUser().getEmail(), '[KFD FTEP] Test', 'The FTEP email script can send mail.');
}
