# Firebase Auth and progress sync setup

The playbook remains usable without an account. Progress is written to this browser immediately; Firestore is contacted only when a signed-in user uploads progress or when their account is first checked after sign-in.

## 1. Configure Firebase

1. Open the [Firebase Console](https://console.firebase.google.com/) and select the `sde-playbook` project.
2. In **Project settings → General**, register a Web app if one is not already registered. Copy its web app configuration values into the environment variables below. These values are public client configuration, not user passwords or service-account credentials.
3. In **Authentication → Sign-in method**, enable **Email/Password**.
4. In **Authentication → Settings → Authorized domains**, add:
   - `sahiljasuja-sde.github.io`
   - `localhost`
5. In **Firestore Database**, create a database using the Spark plan. Choose the production mode option; configure the security rules in the next section before relying on cloud sync.

## 2. Firestore security rules

In **Firestore Database → Rules**, publish these rules. They allow an authenticated user to access only documents beneath their own UID.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/playbook/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

The playbook uses one document per user at `users/{uid}/playbook/progress`. The document stores the unified progress snapshot as a JSON string so one merge write replaces the whole snapshot without leaving deleted map entries behind. The rules protect all documents below that user's `playbook` collection, and deny access to other users' data.

## 3. Local environment

Copy `.env.example` to `.env.local` and fill in the Web app's configuration:

```text
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_STORAGE_BUCKET=
```

The first four values enable Firebase in the app. Messaging sender ID and storage bucket are optional for this Auth + Firestore feature. `.env.local` is ignored by Git; do not put passwords, service-account keys, or Admin SDK credentials in a `VITE_` variable.

## 4. GitHub Pages deployment

In the repository's **Settings → Secrets and variables → Actions → Variables**, add the same `VITE_FIREBASE_*` values from the Web app configuration. The deploy workflow passes them to Vite at build time. Keep `VITE_BASE_PATH=/SDE-Playbook/` in the workflow so GitHub Pages URLs continue to resolve correctly.

Firebase Web API keys are identifiers for the client application, not authorization credentials. Restrict the key to the deployed site and localhost in Google Cloud API key settings where applicable. Firestore access must rely on the published security rules, not on keeping the web configuration secret.

## 5. Sync and backup behavior

- Topic status, revision flags, important topics, topic notes, Markdown checklist state, Study Desk data, and the last visited route are kept locally.
- Each local progress change updates the versioned progress snapshot and marks it as unsynced. No progress click or note edit writes to Firestore.
- After sign-in, the app checks the single progress document. Cloud data is restored automatically on an empty device. If local and cloud update timestamps differ, choose **Load Cloud Progress** or **Keep Local & Upload**.
- **Upload to Cloud** performs one Firestore document write. Failed reads or writes leave local progress intact and display a retryable warning.
- Use **Download JSON Backup** regularly. It works without Firebase configuration or an account.
