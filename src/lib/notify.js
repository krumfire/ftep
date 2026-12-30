// Email notifications, sent by a Google Apps Script web app running as the department Gmail
// account (apps-script/Code.gs). The app renders one of the templates below and POSTs it, with
// the signed-in user's Firebase ID token, to the script URL in VITE_EMAIL_SCRIPT_URL.

const wrap = (body) => `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;color:#1b1d29">
<div style="background:#24215c;color:#fff;padding:14px 18px;border-bottom:4px solid #d71920">
<b>Krum Fire Department</b><br><span style="color:#f2b01e;font-size:12px;letter-spacing:.05em">PARAMEDIC FTEP</span></div>
<div style="padding:18px;border:1px solid #d9dce5;border-top:0">${body}</div>
<p style="font-size:12px;color:#646a7a">This is an automated message from the KFD FTEP app.</p></div>`;

const button = (href, label) =>
  `<p><a href="${href}" style="display:inline-block;background:#d71920;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">${label}</a></p>`;

// Templates: {{key}} is replaced with the HTML-escaped value from `data`.
export const MAIL_TEMPLATES = {
  welcome: {
    subject: 'Your KFD FTEP account is ready',
    html: wrap(`<p>Hello {{name}},</p>
<p>An account has been created for you in the Krum Fire Department Paramedic Field Training &amp; Evaluation Program (FTEP) app.</p>
<p><b>Email:</b> {{email}}<br><b>Role:</b> {{role}}</p>
<p>{{passwordNote}}</p>
{{raw_passwordButton}}
${button('{{appUrl}}', 'Open the FTEP app')}`),
    text: `Hello {{name}},

An account has been created for you in the Krum Fire Department Paramedic FTEP app.
Email: {{email}}
Role: {{role}}

{{passwordNote}}{{passwordText}}

Open the app: {{appUrl}}`,
  },
  approval_request: {
    subject: 'New account waiting for approval: {{userName}}',
    html: wrap(`<p>{{userName}} registered for the FTEP app and is waiting for approval before they can use it.</p>
<p><b>Email:</b> {{userEmail}}<br><b>Rank:</b> {{userRank}}<br><b>Employee ID #:</b> {{userId}}</p>
<p>An administrator or FTO can approve or deny the account on the Sessions page.</p>
${button('{{approveUrl}}', 'Review the request')}`),
    text: `{{userName}} registered for the FTEP app and is waiting for approval.
Email: {{userEmail}}
Rank: {{userRank}}
Employee ID #: {{userId}}

An administrator or FTO can approve or deny it on the Sessions page: {{approveUrl}}`,
  },
  account_approved: {
    subject: 'Your KFD FTEP account has been approved',
    html: wrap(`<p>Hello {{name}},</p>
<p>Your FTEP account was approved by {{approvedBy}}. You can now sign in with your email and password.</p>
${button('{{appUrl}}', 'Open the FTEP app')}`),
    text: `Hello {{name}},

Your FTEP account was approved by {{approvedBy}}. You can now sign in: {{appUrl}}`,
  },
  session_assigned: {
    subject: 'You have been added to an FTEP session: {{trainee}}',
    html: wrap(`<p>Hello {{name}},</p>
<p>You have been added as <b>{{assignment}}</b> on the FTEP session for <b>{{trainee}}</b>.</p>
<p><b>Trainee:</b> {{trainee}}<br><b>FTO(s):</b> {{ftos}}<br><b>Start date:</b> {{startDate}}<br><b>Added by:</b> {{addedBy}}</p>
${button('{{sessionUrl}}', 'Open the session')}`),
    text: `Hello {{name}},

You have been added as {{assignment}} on the FTEP session for {{trainee}}.
Trainee: {{trainee}}
FTO(s): {{ftos}}
Start date: {{startDate}}
Added by: {{addedBy}}

Open the session: {{sessionUrl}}`,
  },
  run_eval_saved: {
    subject: 'Run evaluation saved: {{runTitle}}',
    html: wrap(`<p>Hello {{name}},</p>
<p>{{fto}} saved a run evaluation for you in the FTEP app.</p>
<p><b>Evaluation:</b> {{runTitle}}<br><b>Saved by:</b> {{fto}}<br><b>Saved:</b> {{when}}</p>
<p>Open it to review the ratings and comments, and sign it when it's ready.</p>
${button('{{docUrl}}', 'Open the run evaluation')}`),
    text: `Hello {{name}},

{{fto}} saved a run evaluation for you in the FTEP app.
Evaluation: {{runTitle}}
Saved by: {{fto}}
Saved: {{when}}

Open it: {{docUrl}}`,
  },
  ems_review_ready: {
    subject: 'Run evaluation ready for your review: {{trainee}}',
    html: wrap(`<p>Hello {{name}},</p>
<p>The FTO and trainee have signed a run evaluation that now needs your review and signature as EMS Administrator.</p>
<p><b>Trainee:</b> {{trainee}}<br><b>Evaluation:</b> {{runTitle}}<br><b>Preceptor:</b> {{fto}}</p>
${button('{{docUrl}}', 'Review and sign')}`),
    text: `Hello {{name}},

The FTO and trainee have signed a run evaluation that now needs your review and signature as EMS Administrator.
Trainee: {{trainee}}
Evaluation: {{runTitle}}
Preceptor: {{fto}}

Review and sign: {{docUrl}}`,
  },
  ems_review_reminder: {
    subject: '{{count}} run evaluation(s) waiting for your signature',
    html: wrap(`<p>Hello {{name}},</p>
<p>These run evaluations are signed by the FTO and trainee and are waiting for your review and signature as EMS Administrator:</p>
{{raw_list}}
<p>Sent by {{sentBy}}.</p>
${button('{{appUrl}}', 'Open the FTEP app')}`),
    text: `Hello {{name}},

These run evaluations are waiting for your review and signature as EMS Administrator:
{{listText}}

Sent by {{sentBy}}. Open the app: {{appUrl}}`,
  },
  first_login: {
    subject: 'New FTEP user signed in: {{userName}}',
    html: wrap(`<p>{{userName}} has signed in to the FTEP app for the first time.</p>
<p><b>Email:</b> {{userEmail}}<br><b>Rank:</b> {{userRank}}<br><b>Employee ID #:</b> {{userId}}<br><b>Role:</b> {{userRole}}<br><b>Account:</b> {{howCreated}}</p>
<p>If this person is an FTO or administrator, update their role on the Users page.</p>
${button('{{usersUrl}}', 'Open Users')}`),
    text: `{{userName}} has signed in to the FTEP app for the first time.
Email: {{userEmail}}
Rank: {{userRank}}
Employee ID #: {{userId}}
Role: {{userRole}}
Account: {{howCreated}}

If this person is an FTO or administrator, update their role on the Users page: {{usersUrl}}`,
  },
};

const ROLE_NAMES = { trainee: 'Trainee', fto: 'Field Training Officer', admin: 'Administrator' };

export function appUrl(hash = '') {
  if (typeof window === 'undefined') return '';
  const { origin, pathname } = window.location;
  return `${origin}${pathname}${hash ? `#${hash}` : ''}`;
}

// Marker the email script replaces with the user's "set your password" link.
export const PASSWORD_LINK = '__PASSWORD_LINK__';

// Each helper returns [{ to: [emails], template, data }]; the backend sends them.
// emailedReset: 'link' = the set-password link is inside this email (sent by the department Gmail),
// true = Firebase sends it separately, false = the admin gave a temporary password.
export function welcomeMessages(profile, { emailedReset, selfRegistered }) {
  const withLink = emailedReset === 'link';
  return [{
    to: [profile.email],
    ...(withLink ? { passwordFor: profile.email } : {}),
    template: 'welcome',
    data: {
      name: profile.full_name,
      email: profile.email,
      role: ROLE_NAMES[profile.role] || profile.role,
      passwordNote: selfRegistered
        ? 'An administrator or FTO needs to approve your account before you can use the app. You will get an email when it is approved; then sign in with the email and password you chose.'
        : withLink
          ? 'Use the button below to set your password, then sign in with your email and that password. The link expires in 1 hour; if it does, use “Forgot password?” on the sign-in page.'
        : emailedReset
          ? 'You will receive a separate email with a link to set your password.'
          : 'Your administrator will give you a temporary password. You can change it with “Forgot password?” on the sign-in page.',
      raw_passwordButton: withLink ? button(PASSWORD_LINK, 'Set your password') : '',
      passwordText: withLink ? `\nSet your password: ${PASSWORD_LINK}` : '',
      appUrl: appUrl(),
    },
  }];
}

const ASSIGNMENTS = [
  ['trainee_id', 'the trainee'],
  ['fto1_id', '1st FTO'],
  ['fto2_id', '2nd FTO'],
];

// People newly assigned to a session (compared with `before`, if given).
export function sessionMessages(session, before, profiles, actor) {
  const byId = (id) => profiles.find((p) => p.id === id);
  const out = [];
  const seen = new Set();
  for (const [field, assignment] of ASSIGNMENTS) {
    const id = session[field];
    if (!id || (before && before[field] === id) || seen.has(id)) continue;
    seen.add(id);
    const p = byId(id);
    if (!p?.email) continue;
    out.push({
      to: [p.email],
      template: 'session_assigned',
      data: {
        name: p.full_name,
        assignment,
        trainee: session.trainee_name || '',
        ftos: [session.fto1_name, session.fto2_name].filter(Boolean).join(', ') || '—',
        startDate: session.start_date || '—',
        addedBy: actor?.full_name || '',
        sessionUrl: appUrl(`/s/${session.id}`),
      },
    });
  }
  return out;
}

// To administrators and FTOs when someone registers online.
export function approvalRequestMessages(profile, staff) {
  const to = staff.map((a) => a.email).filter((e) => e && e !== profile.email);
  if (!to.length) return [];
  return [{
    to: to.slice(0, 10),
    template: 'approval_request',
    data: {
      userName: profile.full_name,
      userEmail: profile.email,
      userRank: profile.rank || '—',
      userId: profile.employee_id || '—',
      approveUrl: appUrl('/'),
    },
  }];
}

export function approvedMessages(profile, approver) {
  return [{ to: [profile.email], template: 'account_approved', data: { name: profile.full_name, approvedBy: approver?.full_name || 'an administrator', appUrl: appUrl() } }];
}

export function runEvalSavedMessages(trainee, runTitle, url, actor) {
  if (!trainee?.email) return [];
  const when = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Chicago' });
  return [{ to: [trainee.email], template: 'run_eval_saved', data: { name: trainee.full_name, fto: actor?.full_name || 'Your FTO', runTitle, when, docUrl: url } }];
}

// Push notification to every device where the user turned notifications on. The script checks
// that the sender is an FTO or administrator, looks up the user's devices and sends through
// Firebase Cloud Messaging.
export async function sendPush({ uid, title, body, url }, getToken) {
  if (!emailConfigured || !getToken) return;
  try {
    const idToken = await getToken();
    await fetch(SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'push', idToken, uid, title, body, url }),
    });
  } catch (e) {
    console.warn('Push failed', e);
  }
}

export function emsReadyMessages(admins, { trainee, runTitle, fto, url }) {
  return admins.filter((a) => a.email).map((a) => ({
    to: [a.email], template: 'ems_review_ready', data: { name: a.full_name, trainee, runTitle, fto: fto || '—', docUrl: url },
  }));
}

// items: [{ trainee, title, url }]
export function emsReminderMessages(admins, items, sender) {
  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const list = '<ul>' + items.map((i) => `<li><a href="${esc(i.url)}">${esc(i.trainee)}: ${esc(i.title)}</a></li>`).join('') + '</ul>';
  const listText = items.map((i) => `- ${i.trainee}: ${i.title} ${i.url}`).join('\n');
  return admins.filter((a) => a.email).map((a) => ({
    to: [a.email], template: 'ems_review_reminder',
    data: { name: a.full_name, count: String(items.length), raw_list: list, listText, sentBy: sender?.full_name || 'an administrator', appUrl: appUrl() },
  }));
}

export function firstLoginMessages(profile, admins, { selfRegistered }) {
  const to = admins.map((a) => a.email).filter((e) => e && e !== profile.email);
  if (!to.length) return [];
  return [{
    to,
    template: 'first_login',
    data: {
      userName: profile.full_name,
      userEmail: profile.email,
      userRank: profile.rank || '—',
      userId: profile.employee_id || '—',
      userRole: ROLE_NAMES[profile.role] || profile.role,
      howCreated: selfRegistered ? 'Registered themselves' : 'Created by an administrator',
      usersUrl: appUrl('/admin/users'),
    },
  }];
}

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function render(template, data) {
  const t = MAIL_TEMPLATES[template];
  // Keys starting with raw_ hold HTML this file built itself, so they are not escaped.
  const fill = (s, escape) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => (escape && !k.startsWith('raw_') ? esc(data[k]) : String(data[k] ?? '')));
  return { subject: fill(t.subject, false), text: fill(t.text, false), html: fill(t.html, true) };
}
export const renderText = render;

// ---- Google Apps Script sender ----
const SCRIPT_URL = import.meta.env.VITE_EMAIL_SCRIPT_URL;
export const emailConfigured = Boolean(SCRIPT_URL);

// Sends each message. `getToken` returns the signed-in user's Firebase ID token.
// Failures are logged and never block the action that triggered them.
export async function sendEmails(messages, getToken) {
  if (!messages.length) return;
  if (!emailConfigured || !getToken) {
    console.info('Email not configured (VITE_EMAIL_SCRIPT_URL); skipped', messages.map((m) => m.template));
    return;
  }
  let idToken;
  try {
    idToken = await getToken();
  } catch (e) {
    console.warn('Email skipped: no sign-in token', e);
    return;
  }
  for (const m of messages) {
    const r = render(m.template, m.data);
    try {
      // text/plain + no-cors avoids a CORS preflight, which Apps Script web apps don't answer.
      await fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ idToken, to: m.to, subject: r.subject, html: r.html, text: r.text }),
      });
    } catch (e) {
      console.warn('Email failed', m.template, e);
    }
  }
}

// Sends one email through the script and waits for its answer. Used for password emails, where
// the app needs to know it worked (otherwise it falls back to Firebase's own email).
// Returns true when the department Gmail sent it.
async function postToScript(body) {
  if (!emailConfigured) return false;
  try {
    // A text/plain POST is a "simple" request, so there's no CORS preflight; Apps Script's
    // response (after its redirect) allows any origin, so the answer can be read.
    const res = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!json.ok) console.warn('Email script:', json.error);
    return !!json.ok;
  } catch (e) {
    console.warn('Email script unreachable', e);
    return false;
  }
}

// Welcome / resend email with a set-password link, from the department Gmail.
export async function sendPasswordEmail(message, getToken) {
  if (!emailConfigured) return false;
  let idToken;
  try { idToken = await getToken(); } catch { return false; }
  const r = render(message.template, message.data);
  return postToScript({ idToken, to: message.to, subject: r.subject, html: r.html, text: r.text, passwordFor: message.passwordFor, continueUrl: appUrl() });
}

// "Forgot password?" on the sign-in page (no one is signed in).
export async function requestPasswordReset(email) {
  return postToScript({ action: 'reset', email, continueUrl: appUrl() });
}
