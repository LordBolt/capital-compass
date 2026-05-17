# Capital Compass

Personal finance PWA for monthly spending, budgets, and credit card tracking. Sign in with Google; data syncs to your Firebase account.

## Features

- Monthly overview with budgets and savings
- Transaction ledger with categories
- Credit card balance and settlements
- Light / dark theme
- Offline-friendly (Firestore cache)
- Installable on phone and desktop (PWA)

## Stack

- React 19, Vite 8, Tailwind CSS
- Firebase Auth + Firestore
- PWA via `vite-plugin-pwa`

## Local setup

1. **Install dependencies**

```bash
npm install
```

2. **Environment variables**

```bash
cp .env.example .env
```

Fill in all `VITE_FIREBASE_*` values from [Firebase Console](https://console.firebase.google.com/) → Project settings → Your apps.

3. **Firestore security rules** (first time only)

```bash
npx firebase login
npm run firebase:deploy-rules
```

4. **Run locally**

```bash
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Preview production build |
| `npm test` | Unit tests |
| `npm run lint` | ESLint |
| `npm run firebase:deploy-rules` | Deploy `firestore.rules` |

## Deploy and install on devices

See **[DEPLOY.md](./DEPLOY.md)** for GitHub, Vercel, Firebase authorized domains, and installing the PWA on iOS, Android, and PC.

## Project layout

```
src/
  App.jsx                 App shell and routing
  useVault.js             Firestore sync
  hooks/                  Theme, finance calculations
  components/             UI panels and navigation
  TransactionModal.jsx    Add / edit entries
firestore.rules           Per-user data access (deploy to Firebase)
firebase.json             Firebase CLI config
```

## Security notes

- Never commit `.env` (it is gitignored).
- Deploy `firestore.rules` before sharing the app with anyone.
- Add your production URL to Firebase **Authentication → Authorized domains**.
