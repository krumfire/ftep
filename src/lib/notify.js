// Email notifications, sent through EmailJS (https://www.emailjs.com).
// The app renders one of the templates below and hands EmailJS the recipient, subject and body.
// EmailJS needs ONE generic template (see README): To = {{to_email}}, Subject = {{subject}},
// Content = {{{html}}}.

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
${button('{{appUrl}}', 'Open the FTEP app')}`),
    text: `Hello {{name}},

An account has been created for you in the Krum Fire Department Paramedic FTEP app.
Email: {{email}}
Role: {{role}}

{{passwordNote}}

Open the app: {{appUrl}}`,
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

// Each helper returns [{ to: [emails], template, data }]; the backend sends them.
export function welcomeMessages(profile, { emailedReset, selfRegistered }) {
  return [{
    to: [profile.email],
    template: 'welcome',
    data: {
      name: profile.full_name,
      email: profile.email,
      role: ROLE_NAMES[profile.role] || profile.role,
      passwordNote: selfRegistered
        ? 'Sign in with the email and password you chose when you registered.'
        : emailedReset
          ? 'You will receive a separate email with a link to set your password.'
          : 'Your administrator will give you a temporary password. You can change it with “Forgot password?” on the sign-in page.',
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
      usersUrl: appUrl('/users'),
    },
  }];
}

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function render(template, data) {
  const t = MAIL_TEMPLATES[template];
  const fill = (s, escape) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => (escape ? esc(data[k]) : String(data[k] ?? '')));
  return { subject: fill(t.subject, false), text: fill(t.text, false), html: fill(t.html, true) };
}
export const renderText = render;

// ---- EmailJS ----
const EMAILJS = {
  service: import.meta.env.VITE_EMAILJS_SERVICE_ID,
  template: import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
  key: import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
};
export const emailConfigured = Boolean(EMAILJS.service && EMAILJS.template && EMAILJS.key);

// Sends each message. Failures are logged and never block the action that triggered them.
export async function sendEmails(messages) {
  if (!messages.length) return;
  if (!emailConfigured) {
    console.info('Email not configured (VITE_EMAILJS_*); skipped', messages.map((m) => m.template));
    return;
  }
  for (const m of messages) {
    const r = render(m.template, m.data);
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS.service,
          template_id: EMAILJS.template,
          user_id: EMAILJS.key,
          template_params: { to_email: m.to.join(','), subject: r.subject, html: r.html, text: r.text },
        }),
      });
      if (!res.ok) console.warn('Email failed', m.template, res.status, await res.text());
    } catch (e) {
      console.warn('Email failed', m.template, e);
    }
  }
}
