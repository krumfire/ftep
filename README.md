# KFD Paramedic FTEP

Web app for the Krum Fire Department Paramedic Field Training & Evaluation Program. It replaces the paper Paramedic FTO Workbook with forms that FTOs and trainees fill out and sign on a phone, tablet or computer.

**What it includes** (all transcribed from the department's forms):

- Workbook cover and Documentation of Completion (FTO, EMS Administrator and Assistant Fire Chief sign-off, plus the Training Division block)
- Field Training Objectives: 46 objectives across 8 modules, each with a date and the FTO's initials
- All 14 Skills/Procedure Check Lists (Pass/Fail, date, FTO initials and ID #, trainee and FTO signatures; the Release check list adds the EMS Administrator and Medical Director)
- Paramedic Airway Skill Check Off: an attempt log that counts toward 20 successful airways (15 with the 1st FTO, 5 with the 2nd)
- Paramedic Megacode Evaluations, as many as needed (1-5 ratings, narratives, Pass/Fail result)
- Run Evaluation Forms, as many as needed (0-3 scoring rubric, total score, trainee self-evaluation, trainee, preceptor and EMS Administrator signatures)
- Trainee Evaluation of Field Training Officer
- FTO Essay: the trainee uploads the essay and the EMS Captain scores it against the criteria

**Accounts and roles.** People can register themselves with an email and password, and those accounts start as **Trainee**. On the Users page, an **Administrator** can also **Add user**: they create the account with any role and either set a temporary password or have Firebase email the person a link to set their own. Administrators can change anyone's role at any time.

| Role | Can do |
|---|---|
| Trainee | See their own FTEP book, write run-eval self-evaluations, fill out the FTO evaluation, upload the essay, sign the trainee lines |
| FTO | Start FTEP sessions, fill out every form, initial line items, sign the FTO/preceptor lines |
| Administrator | Everything an FTO can do, plus the admin panel, creating users and assigning roles, admin signature lines (EMS Administrator, EMS Captain, Assistant Chief, Medical Director), unlocking signed forms and deleting sessions |

**Signatures.** Each person signs with a finger, stylus or mouse while logged in to their own account. The app saves the signature image along with the signer's name, rank, ID # and the time. Once every required signature on a form is in, the form locks. Only an administrator can unlock it, either directly or by removing a signature.

**Admin panel.** Lists every FTEP session with its progress. You can search and filter, print, export a summary CSV, or export a full JSON backup (signatures included). From any session you can also print the whole book (use "Save as PDF" in the print dialog to get a PDF) or export that session as CSV/JSON.

**Demo mode.** If Firebase isn't configured, the app runs in demo mode and keeps everything in the browser's local storage, so you can try it right away. The first account registered in demo mode becomes the administrator. Demo data is **not secure** and stays on that one device.

---

## Setup

### 1. Firebase (authentication + database)

1. Go to https://console.firebase.google.com and create a project (for example `krum-fire-ftep`). Google Analytics is optional.
2. **Authentication** > Get started > **Email/Password** > Enable.
3. **Firestore Database** > Create database > choose a location (us-central or another US region) > start in **production mode**.
4. Firestore > **Rules**: paste in (and re-publish whenever this file changes) the contents of [`firestore.rules`](firestore.rules) and click **Publish**. (Or run `npx firebase-tools deploy --only firestore:rules`.)
5. Project settings (gear icon) > General > Your apps > **Web app** (`</>`). Register it and copy the `apiKey`, `authDomain`, `projectId` and `appId` values.
6. Authentication > Settings > **Authorized domains**: add `krumfire.github.io` (plus your custom domain, if you use one).

### 2. Cloudinary (essay file storage)

1. Sign in at https://console.cloudinary.com. Your **Cloud name** is on the dashboard.
2. Settings > **Upload** > Upload presets > **Add upload preset**:
   - Signing mode: **Unsigned**
   - Folder: `ftep` (optional)
   - Allowed formats: `pdf,doc,docx` (recommended)
   - Save it and copy the preset name.

> Unsigned uploads mean anyone who knows the preset name can upload to it, and uploaded files are reachable by their (hard-to-guess) URL. That's normally fine for training essays. If you want stricter control, use a Cloudinary "authenticated" delivery type with a small signing function (for example a Firebase Cloud Function).

### 2b. Email notifications (Google Apps Script)

The app sends email from the department Gmail account (krumfiredepartment@gmail.com) through a small Google Apps Script web app, the same approach the timesheet app uses. It sends:
- **Welcome:** to a person when their account is created, whether they registered themselves or an admin added them
- **Added to a session:** to the trainee and FTOs when they're put on an FTEP session (or added to one later)
- **First sign-in:** to every administrator when a new user signs in for the first time
- **Password links:** the "set your password" link for new users (inside the welcome email), for **Resend account email**, and for **Forgot password?** on the sign-in page. The script creates the Firebase password link itself, so these come from the department Gmail too and show in its **Sent** folder. If the script can't be reached, Firebase sends its own reset email instead.

The script accepts requests only from users signed in to the app (except Forgot password, which only ever sends a fixed reset email to a registered user's own address), it sends only to email addresses that are registered FTEP users, and only administrators can send password links for other people. krumfiredepartment@gmail.com must be an **owner** of the Firebase project, because the script reads profiles and creates password links as that account.

Setup:
1. Sign in to Google as **krumfiredepartment@gmail.com** and go to https://script.google.com > **New project**. Name it `KFD FTEP Email`.
2. Delete the sample code and paste in the contents of [`apps-script/Code.gs`](apps-script/Code.gs). Save.
   Then **Project Settings** (gear) > check **Show "appsscript.json" manifest file in editor**, open `appsscript.json` in the editor, replace it with [`apps-script/appsscript.json`](apps-script/appsscript.json), and save. (It lists the permissions the script needs, including creating Firebase password links.)
3. **Project Settings** (gear) > **Script properties** > add:
   - `FIREBASE_API_KEY` = the Firebase Web API key (the same value as `VITE_FIREBASE_API_KEY`)
   - `FIREBASE_PROJECT_ID` = the Firebase project ID
4. Back in the editor, choose the `testSend` function and click **Run**. Approve the permission prompts ("Advanced" > "Go to KFD FTEP Email" is expected for your own script). You should get a test email.
   Optional: run `testPasswordLink` to check password links (it needs an FTEP login for krumfiredepartment@gmail.com, or change the address in the function).
5. **Deploy > New deployment** > type **Web app**:
   - Execute as: **Me (krumfiredepartment@gmail.com)**
   - Who has access: **Anyone**
   - Click Deploy and copy the **Web app URL** (it ends in `/exec`).
6. Add that URL as the repository variable `VITE_EMAIL_SCRIPT_URL` (step 3 below), then re-run the deploy.

Notes:
- A free Gmail account can send to about 100 recipients a day through Apps Script.
- If you change `Code.gs` later, use **Deploy > Manage deployments > Edit > New version** so the URL stays the same.
- If `VITE_EMAIL_SCRIPT_URL` isn't set, the app still works and just skips sending email.

### 3. GitHub repository and Pages

1. Upload every file in this folder to the `krumfire/ftep` repository on the `main` branch. Skip `node_modules/` and `dist/` if they are present.
2. Repo **Settings > Pages**: under Source, choose **GitHub Actions**.
3. Repo **Settings > Secrets and variables > Actions > Variables** tab: add these **repository variables**:

   | Name | Value |
   |---|---|
   | `VITE_FIREBASE_API_KEY` | from Firebase step 5 |
   | `VITE_FIREBASE_AUTH_DOMAIN` | e.g. `krum-fire-ftep.firebaseapp.com` |
   | `VITE_FIREBASE_PROJECT_ID` | e.g. `krum-fire-ftep` |
   | `VITE_FIREBASE_APP_ID` | from Firebase step 5 |
   | `VITE_CLOUDINARY_CLOUD_NAME` | your Cloudinary cloud name |
   | `VITE_CLOUDINARY_UPLOAD_PRESET` | the unsigned preset name |
   | `VITE_EMAIL_SCRIPT_URL` | the Apps Script web app URL (ends in `/exec`) |

   These values are designed to be public in a web app. Security comes from the Firestore rules, not from hiding them.
4. **Actions** tab > "Deploy to GitHub Pages" > **Run workflow**. Every later push to `main` redeploys automatically. The site will be at `https://krumfire.github.io/ftep/`.

> GitHub Pages on a **private** repository requires a paid GitHub plan (Pro, Team or Enterprise). On a free plan, the repository must be public. The code contains no secrets, and all data lives in Firebase.

### Documents

The **Documents** page (in the menu) holds protocols, policies, forms and other reference material. Everyone signed in can open them; administrators and FTOs can upload files (up to 10 MB, stored in Cloudinary under `ftep/library`) or add links, and edit or delete them.

Cloudinary blocks PDF and ZIP delivery on new accounts by default. If an uploaded PDF won't open, go to Cloudinary **Settings > Security** and turn on **Allow delivery of PDF and ZIP files**.

### New accounts need approval

People who register online start as trainees **waiting for approval**. Until an administrator or FTO approves them they only see a "Waiting for approval" screen, and the security rules block them from reading anything. Administrators and FTOs see **Accounts waiting for approval** at the top of the Sessions page (and on Admin > Users) with Approve and Deny buttons, and get an email when someone registers. The person gets an email when they're approved. Accounts an administrator creates on the Users page are active right away.

### 4. Create the first administrator

1. Open the site and register your account.
2. In the Firebase console go to Firestore > `profiles` > the document with your email, change `role` from `trainee` to `admin` and `status` from `pending` to `active`, and save.
3. Sign out and back in. You'll now see **Admin** and **Users** in the menu, and you can promote FTOs and other administrators from the app.

### Using it

1. Each trainee registers an account.
2. An FTO or admin clicks **New FTEP session**, picks the trainee and the 1st/2nd FTO, and creates it. The full workbook is generated automatically.
3. FTOs open each form, record results (the **Initial** / **Pass** buttons stamp their initials and ID #), click **Save**, and sign.
4. Trainees log in on their own device to sign their lines, write self-evaluations, complete the FTO evaluation and upload their essay.
5. Admins review everything in the **Admin** panel and print or export it.

The app can be installed on a phone's home screen (Share > Add to Home Screen on iPhone, or the browser menu > Install app on Android).

---

## Local development

```bash
npm install
cp .env.example .env.local   # optional: fill in Firebase/Cloudinary, or leave blank for demo mode
npm run dev                  # http://localhost:5173
npm run build                # production build in dist/
```

## Project layout

```
src/forms/definitions.js  all form content (objectives, check lists, rubrics) - edit here to change a form
src/forms/Editors.jsx     form screens
src/components/           signature pad and signature block
src/pages/                login/register, sessions, admin, users, print view
src/lib/firebaseBackend.js  Firebase Auth + Firestore
src/lib/cloudinary.js     essay uploads
src/changelog.js          version history shown in the app ("What's new"); also CHANGELOG.md
src/lib/notify.js         email notification wording + sending
apps-script/Code.gs       Google Apps Script email sender (paste into script.google.com)
src/lib/demoBackend.js    browser-only demo mode
firestore.rules           database security rules (publish these in Firebase)
.github/workflows/deploy.yml  builds and deploys to GitHub Pages
```

## Known limitations (v1)

- Line-item initials (check list rows, objectives, airway rows) are stamped with the logged-in FTO's identity in the app. The database rules enforce full signatures, but they don't verify each individual row stamp.
- Signing happens on each person's own account, so a trainee signs from their own login rather than on the FTO's device.
- There is no offline mode. Saving requires an internet connection.

## Scenario checkoffs

Administrators and FTOs can add four scenario checkoffs to a session: one random cardiac, respiratory, pediatric and trauma scenario from the [KFD Sim Monitor](https://krumfire.github.io/sim/). Each scenario gets pass/fail benchmarks built from its KFD 2026 protocol pages (`src/scenarios/benchmarks.js`). Trainees can't see them, and `firestore.rules` blocks them from the `scenario_checks` collection.

The scenario bank is copied from the sim repo into `src/scenarios/simBank.js`. To refresh it after the sim app changes:

```
git clone https://github.com/krumfire/sim /tmp/sim
node scripts/import-sim-scenarios.mjs /tmp/sim
```

## Push notifications

Trainees get an email and a push notification when an FTO or administrator saves a run evaluation for them. Push goes through Firebase Cloud Messaging, sent by the Apps Script (`action: 'push'`).

Setup, once:
1. Firebase console > Project settings > Cloud Messaging > Web Push certificates > **Generate key pair**. Copy the key.
2. GitHub repo > Settings > Secrets and variables > Actions > Variables: add `VITE_FIREBASE_VAPID_KEY` with that key, then re-run the deploy.
3. Update the Apps Script with the new `apps-script/Code.gs` and `appsscript.json`, run `testSend` to approve the new permission, and deploy a **New version**.

Each person turns notifications on per device under **My profile > Notifications on this device**. On iPhone and iPad this only works from the Home Screen app (iOS 16.4 or newer). Device tokens are stored in the `push_tokens` collection.
