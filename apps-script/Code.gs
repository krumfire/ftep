/**
 * Krum Fire Department FTEP - email sender (Google Apps Script web app).
 *
 * Deploy this from the krumfiredepartment@gmail.com Google account (an owner of the Firebase
 * project). Every email is sent with MailApp, so it shows in that account's Sent folder.
 *
 * Requests (JSON, POSTed by the FTEP app):
 *  1. Notification   { idToken, to: [emails], subject, html, text }
 *  2. Password email  { idToken, to: [email], subject, html, text, passwordFor: email, continueUrl }
 *     The script creates a Firebase "set your password" link for `passwordFor` and puts it where
 *     the message says __PASSWORD_LINK__. Only administrators may send these for other people.
 *  3. Forgot password { action: 'reset', email, continueUrl }   (no sign-in needed)
 *  4. Push notification { action: 'push', idToken, uid, title, body, url }   (FTOs and admins; anyone to an EMS administrator)
 *     The script sends its own fixed email with a password link, only to registered, active users.
 *
 * Abuse protection:
 *  - Requests 1 and 2 need a valid Firebase ID token (the sender is signed in to the FTEP app).
 *  - Every recipient must be a registered FTEP user (has a profile in Firestore).
 *  - At most 10 recipients per message, and the subject is always prefixed "[KFD FTEP]".
 *  - Request 3 can't choose the wording or the recipient beyond a registered user's own address.
 *
 * Script properties (Project Settings > Script properties):
 *   FIREBASE_API_KEY     the app's Firebase Web API key
 *   FIREBASE_PROJECT_ID  the Firebase project ID
 *
 * The appsscript.json manifest in this folder lists the permissions the script needs
 * (sending mail, calling Google APIs as you, and creating Firebase password links).
 */

var MAX_RECIPIENTS = 10;
var LINK_MARK = '__PASSWORD_LINK__';
var FROM_NAME = 'Krum Fire Department FTEP';

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var cfg = config_();
    if (!cfg) return reply_({ ok: false, error: 'Script properties not set' });

    if (req.action === 'reset') return reply_(forgotPassword_(req, cfg));

    var caller = req.idToken ? verifyToken_(req.idToken, cfg.apiKey) : null;
    if (!caller) return reply_({ ok: false, error: 'Not signed in' });

    if (req.action === 'push') return reply_(push_(req, caller, cfg));

    var to = (req.to || []).map(normEmail_).filter(String);
    if (!to.length || to.length > MAX_RECIPIENTS) return reply_({ ok: false, error: 'Bad recipients' });
    for (var i = 0; i < to.length; i++) {
      if (!findProfile_(to[i], cfg)) return reply_({ ok: false, error: 'Recipient is not a registered user' });
    }

    var html = String(req.html || '');
    var text = String(req.text || '');
    if (req.passwordFor) {
      var target = normEmail_(req.passwordFor);
      // Admins can send anyone their password link; anyone else only themselves.
      if (target !== normEmail_(caller.email)) {
        var me = getProfile_(caller.localId, cfg);
        if (!me || me.role !== 'admin' || me.disabled) return reply_({ ok: false, error: 'Only administrators can send password links' });
      }
      if (to.length !== 1 || to[0] !== target) return reply_({ ok: false, error: 'A password link can only go to its own user' });
      var link = passwordLink_(target, req.continueUrl, cfg);
      html = html.split(LINK_MARK).join(link);
      text = text.split(LINK_MARK).join(link);
    }

    MailApp.sendEmail({
      to: to.join(','),
      subject: '[KFD FTEP] ' + String(req.subject || '').slice(0, 200),
      htmlBody: html,
      body: text,
      name: FROM_NAME,
    });
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: String(err) });
  }
}

// Push notification to every device a user turned notifications on for (push_tokens
// collection), through Firebase Cloud Messaging. Only FTOs and administrators can send.
function push_(req, caller, cfg) {
  var me = getProfile_(caller.localId, cfg);
  var target = getProfile_(String(req.uid || ''), cfg);
  if (!target || target.disabled) return { ok: false, error: 'Unknown user' };
  // FTOs and administrators can notify anyone. Any signed-in user can notify an EMS administrator
  // (a trainee's signature can be the one that makes a run evaluation ready for review).
  var staff = me && !me.disabled && (me.role === 'fto' || me.role === 'admin');
  if (!staff && !(me && !me.disabled && target.ems_admin === true)) return { ok: false, error: 'Only FTOs and administrators can send notifications' };
  var rows = googleApi_('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId) + '/databases/(default)/documents:runQuery', {
    structuredQuery: {
      from: [{ collectionId: 'push_tokens' }],
      where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: String(req.uid) } } },
      limit: 20,
    },
  }, cfg) || [];
  var url = String(req.url || '');
  if (url.indexOf('https://') !== 0) url = '';
  var sent = 0;
  rows.forEach(function (r) {
    if (!r.document) return;
    var token = fields_(r.document).token;
    if (!token) return;
    var res = UrlFetchApp.fetch('https://fcm.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId) + '/messages:send', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': cfg.projectId },
      muteHttpExceptions: true,
      payload: JSON.stringify({ message: {
        token: token,
        webpush: {
          headers: { Urgency: 'high', TTL: '86400' },
          data: { title: String(req.title || 'KFD FTEP').slice(0, 100), body: String(req.body || '').slice(0, 300), url: url },
        },
      } }),
    });
    var code = res.getResponseCode();
    if (code === 200) sent++;
    else if (code === 404) {
      // The device unsubscribed or the token expired: forget it.
      UrlFetchApp.fetch('https://firestore.googleapis.com/v1/' + r.document.name, {
        method: 'delete', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': cfg.projectId },
      });
    } else {
      console.warn('FCM send failed ' + code + ': ' + res.getContentText().slice(0, 300));
    }
  });
  return { ok: true, sent: sent };
}

// "Forgot password?" on the sign-in page. Always answers ok so it can't be used to test
// which emails are registered.
function forgotPassword_(req, cfg) {
  var email = normEmail_(req.email);
  var p = email && findProfile_(email, cfg);
  if (!p || p.disabled) return { ok: true };
  var link = passwordLink_(email, req.continueUrl, cfg);
  var name = p.full_name || '';
  MailApp.sendEmail({
    to: email,
    subject: '[KFD FTEP] Reset your password',
    name: FROM_NAME,
    body: 'Hello ' + name + ',\n\nUse this link to set a new password for the KFD FTEP app:\n' + link +
      '\n\nThe link expires in 1 hour. If you did not ask for this, you can ignore this email.',
    htmlBody: '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;color:#1b1d29">' +
      '<div style="background:#24215c;color:#fff;padding:14px 18px;border-bottom:4px solid #d71920"><b>Krum Fire Department</b><br>' +
      '<span style="color:#f2b01e;font-size:12px;letter-spacing:.05em">PARAMEDIC FTEP</span></div>' +
      '<div style="padding:18px;border:1px solid #d9dce5;border-top:0"><p>Hello ' + esc_(name) + ',</p>' +
      '<p>Use the button below to set a new password for the KFD FTEP app.</p>' +
      '<p><a href="' + esc_(link) + '" style="display:inline-block;background:#d71920;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Set your password</a></p>' +
      '<p style="font-size:13px;color:#646a7a">The link expires in 1 hour. If you did not ask for this, you can ignore this email.</p></div></div>',
  });
  return { ok: true };
}

// Simple check that the web app is deployed and can reach this script.
function doGet() {
  return reply_({ ok: true, service: 'KFD FTEP email', quotaRemaining: MailApp.getRemainingDailyQuota() });
}

function config_() {
  var props = PropertiesService.getScriptProperties();
  var apiKey = props.getProperty('FIREBASE_API_KEY');
  var projectId = props.getProperty('FIREBASE_PROJECT_ID');
  return apiKey && projectId ? { apiKey: apiKey, projectId: projectId } : null;
}

// Calls a Google API as this account (an owner of the Firebase project).
function googleApi_(url, body, cfg) {
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': cfg.projectId },
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });
  var code = res.getResponseCode();
  var json = JSON.parse(res.getContentText() || '{}');
  if (code !== 200) throw new Error('Google API ' + code + ': ' + ((json.error && json.error.message) || res.getContentText()));
  return json;
}

// Creates a Firebase "reset password" link without Firebase sending its own email.
function passwordLink_(email, continueUrl, cfg) {
  var url = 'https://identitytoolkit.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId) + '/accounts:sendOobCode';
  var body = { requestType: 'PASSWORD_RESET', email: email, returnOobLink: true };
  if (continueUrl && /^https:\/\//.test(continueUrl)) {
    try {
      return googleApi_(url, Object.assign({ continueUrl: continueUrl }, body), cfg).oobLink;
    } catch (e) {
      // e.g. the app's domain isn't in Firebase > Authentication > Settings > Authorized domains.
      console.warn('continueUrl rejected, sending link without it: ' + e);
    }
  }
  return googleApi_(url, body, cfg).oobLink;
}

// The Firebase user for a valid ID token ({ localId, email }), or null.
function verifyToken_(idToken, apiKey) {
  var res = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(apiKey), {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ idToken: idToken }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) return null;
  var body = JSON.parse(res.getContentText());
  return body.users && body.users.length ? body.users[0] : null;
}

// Profile with this email, or null.
function findProfile_(email, cfg) {
  var rows = googleApi_('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId) + '/databases/(default)/documents:runQuery', {
    structuredQuery: {
      from: [{ collectionId: 'profiles' }],
      where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } },
      limit: 1,
    },
  }, cfg);
  for (var i = 0; i < rows.length; i++) if (rows[i].document) return fields_(rows[i].document);
  return null;
}

function getProfile_(uid, cfg) {
  var res = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId) +
    '/databases/(default)/documents/profiles/' + encodeURIComponent(uid), {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': cfg.projectId },
    muteHttpExceptions: true,
  });
  return res.getResponseCode() === 200 ? fields_(JSON.parse(res.getContentText())) : null;
}

// Firestore REST document -> plain { field: value } (strings and booleans are all we need).
function fields_(d) {
  var out = {};
  var f = d.fields || {};
  for (var k in f) out[k] = 'stringValue' in f[k] ? f[k].stringValue : 'booleanValue' in f[k] ? f[k].booleanValue : null;
  return out;
}

function normEmail_(x) { return String(x || '').trim().toLowerCase(); }
function esc_(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Run once from the editor to grant permissions and send yourself a test email.
function testSend() {
  MailApp.sendEmail(Session.getActiveUser().getEmail(), '[KFD FTEP] Test', 'The FTEP email script can send mail.');
}

// Run from the editor to check password links work: creates a link for this account's own
// FTEP login (if it has one) and emails it to you. Change the address to test another user.
function testPasswordLink() {
  var cfg = config_();
  var email = Session.getActiveUser().getEmail();
  var link = passwordLink_(email, '', cfg);
  MailApp.sendEmail(email, '[KFD FTEP] Test password link', 'Password link works:\n' + link);
}
