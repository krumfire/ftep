// App version history, shown on the "What's new" page.
// When you ship a change: bump "version" in package.json and add an entry at the TOP of this list
// (and of CHANGELOG.md). Use MAJOR.MINOR.PATCH: PATCH for fixes, MINOR for new features.
export const CHANGELOG = [
  {
    version: '1.17.5',
    date: '2026-12-30',
    changes: ['Run and megacode date groups now start expanded; tap a date to collapse it'],
  },
  {
    version: '1.17.4',
    date: '2026-12-30',
    changes: ['Each check list under Skills / Procedure Check Lists shows its percent complete with a progress bar (tasks passed and initialed)'],
  },
  {
    version: '1.17.3',
    date: '2026-12-29',
    changes: ['The stat cards at the top of a session are clickable: run evals and megacodes open their list pages, objectives, airways and essay open their forms, and check lists, overall and scenarios scroll to their section'],
  },
  {
    version: '1.17.2',
    date: '2026-12-29',
    changes: ['Run and megacode evaluation lists are grouped by date, newest day first. Each day expands and collapses (the newest day starts open) and shows how many are signed'],
  },
  {
    version: '1.17.1',
    date: '2026-12-29',
    changes: [
      'All dates and times now use Central time (America/Chicago) on every device; times show CST or CDT',
      'Fixed new forms defaulting to tomorrow\'s date after 6 PM, and form dates showing a day early in some places',
    ],
  },
  {
    version: '1.17.0',
    date: '2026-12-30',
    changes: [
      'EMS administrators: on Admin > Users, mark one or more FTOs or administrators as EMS administrator. They sign the existing EMS Administrator Approval line on run evaluations',
      'Once the FTO and the trainee have both signed a run evaluation, every EMS administrator gets an email and push notification to review and sign it',
      'EMS administrators see "Waiting for EMS Administrator signature" on their home page',
      'Admin > FTEP Sessions lists every run evaluation waiting for the EMS administrator, with a "Remind EMS administrators" button that emails and pushes them the list',
    ],
  },
  {
    version: '1.16.1',
    date: '2026-12-30',
    changes: ['Removed the New buttons for run and megacode evaluations from the session page; start new ones from their list pages'],
  },
  {
    version: '1.16.0',
    date: '2026-12-30',
    changes: [
      'Run Evaluations and Megacode Evaluations each have their own page (newest first, with the evaluator and signature status), so they no longer fill up the session page',
      'The session page shows one line for each with the count and how many are signed; New still works from the session page or the list page',
    ],
  },
  {
    version: '1.15.3',
    date: '2026-12-29',
    changes: ['Sign opens the signature box on the first tap; unsaved changes are saved when the signature is applied, and notifications send in the background'],
  },
  {
    version: '1.15.2',
    date: '2026-12-28',
    changes: ['Run evaluations: the trainee gets one email and push notification per evaluation, right away on the first save, instead of one for every save and signature'],
  },
  {
    version: '1.15.1',
    date: '2026-12-28',
    changes: ['Run evaluations: the trainee now gets the email and push notification immediately on every save (the 30-minute limit is removed)'],
  },
  {
    version: '1.15.0',
    date: '2026-12-28',
    changes: [
      'When an FTO or administrator saves a run evaluation, the trainee gets an email and a push notification with a link to it (at most once every 30 minutes per evaluation)',
      'Push notifications: turn them on per device under My profile > Notifications on this device. On iPhone and iPad, add the app to the Home Screen first',
    ],
  },
  {
    version: '1.14.2',
    date: '2026-12-24',
    changes: ['Fixed date and time boxes running off the screen on iPhones; they now match the other boxes in size and alignment'],
  },
  {
    version: '1.14.1',
    date: '2026-12-23',
    changes: ['Scenario checkoffs: protocol links open in a separate pop-up window (reused for every link) instead of a new browser tab'],
  },
  {
    version: '1.14.0',
    date: '2026-12-23',
    changes: [
      'Scenario Checkoffs on each session (administrators and FTOs only): “Add scenario checkoff” draws one random cardiac, respiratory, pediatric and trauma scenario from the KFD Sim Monitor',
      'Each scenario has pass/fail benchmarks built from its KFD 2026 protocol treatments, critical errors and transport, with links to the protocol pages; any failed critical benchmark fails the scenario',
      'Scenario details (dispatch, history, patient states, debrief questions), evaluator comments and signature; signed checkoffs lock and print with the FTEP book for staff',
      'Trainees cannot see scenario checkoffs, and the security rules block them',
    ],
  },
  {
    version: '1.13.2',
    date: '2026-12-22',
    fixes: true,
    changes: ['Admin › FTEP Sessions: actions are now just View (eye) and Print icons, and the table fits without a side scroll bar'],
  },
  {
    version: '1.13.1',
    date: '2026-12-22',
    fixes: true,
    changes: ['The theme button in the header is now the same height as Sign out'],
  },
  {
    version: '1.13.0',
    date: '2026-12-22',
    changes: [
      'Dark mode: the button at the top right switches between Automatic (matches your phone or computer), Light and Dark. Your choice is remembered on each device',
      'Printouts are always light, and signatures stay readable in dark mode',
    ],
  },
  {
    version: '1.12.0',
    date: '2026-12-21',
    changes: [
      'New Documents section in the menu: everyone can open protocols, policies, forms and other reference material, organized by category with search',
      'Administrators and FTOs can upload files (up to 10 MB) or add links, and edit or delete them; changes are recorded in the audit log',
    ],
  },
  {
    version: '1.11.0',
    date: '2026-12-21',
    changes: [
      'Accounts created online must be approved by an administrator or FTO before they can use the app; until then the person sees a “Waiting for approval” screen',
      'Administrators and FTOs see “Accounts waiting for approval” with Approve and Deny on the Sessions page (and Admin › Users), and get an email when someone registers',
      'The person gets an email when their account is approved; approvals and denials are recorded in the audit log',
    ],
  },
  {
    version: '1.10.0',
    date: '2026-12-21',
    changes: ['New KFD FTEP app icon (FTEP monogram with the lone star and a KRUM FD bar) for home screens and the browser tab'],
  },
  {
    version: '1.9.1',
    date: '2026-12-21',
    fixes: true,
    changes: [
      'Fixed the home screen icon when saving the app to a phone or Mac: it now uses the KFD patch (without the “For Them” script) on a square navy background, sized correctly instead of stretched',
      'Sharper KFD patch logo throughout the app',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-12-21',
    changes: [
      'Password links are now sent from krumfiredepartment@gmail.com (so they show in its Sent folder): new users get a “Set your password” button in their welcome email, and Resend account email and Forgot password use it too',
      'If the email script can’t be reached, Firebase sends its own password email as a backup',
    ],
  },
  {
    version: '1.8.1',
    date: '2026-12-21',
    fixes: true,
    changes: [
      'Airway check-off log now fits inside the page (Delete is an icon; tighter columns) and Add attempt has proper spacing',
      'Megacode rating tables line up: every section uses the same column widths',
      'Yes and No buttons are the same size everywhere, and no longer stretch across the page',
    ],
  },
  {
    version: '1.8.0',
    date: '2026-12-21',
    changes: [
      'Administrators can allow or block each FTO from starting new FTEP sessions (Admin › Users, “New sessions” column). Administrators can always start sessions',
      'Removed the “+” icon from the New FTEP session, New and Add attempt buttons',
    ],
  },
  {
    version: '1.7.0',
    date: '2026-12-21',
    changes: [
      'Version number shown at the bottom of every page, with this “What’s new” history of changes',
      'Each audit log entry records the app version it was made with',
    ],
  },
  {
    version: '1.6.0',
    date: '2026-12-21',
    changes: [
      'Admins can edit users (name, rank/title, employee ID #, role); name changes carry over to FTEP sessions',
    ],
  },
  {
    version: '1.5.1',
    date: '2026-12-21',
    fixes: true,
    changes: [
      'Fixed “You do not have permission” when creating an FTEP session (database rules update)',
      'Fixed trainees being unable to sign forms',
      'Deleted users now see “account deleted” instead of a permission error',
      'Check lists always appear in workbook order',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-21',
    changes: [
      'Cleaner mobile layout: icon buttons, grouped Export menu, ⋮ menu for user actions, compact cards',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-21',
    changes: [
      'Admin area reorganized into tabs: FTEP Sessions, Users and Audit Log',
      'Resend the new account email to restored (or any) users',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-21',
    changes: [
      'Admins can delete and restore users',
      'Audit log of all activity: who did what, and when',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-21',
    changes: [
      'Email notifications from the department Gmail (via Google Apps Script): welcome email, added to a session, and admin alert on a new user’s first sign-in',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-21',
    changes: [
      'Admins can create users and assign roles',
      'Layout spacing fixes; “+” removed from New buttons',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-20',
    changes: [
      'First release: email/password accounts, the full Paramedic FTO Workbook (objectives, 14 check lists, airway check off, megacodes, run evaluations, trainee evaluation of FTO, essay), drawn signatures with form locking, admin panel with print and export',
    ],
  },
];
