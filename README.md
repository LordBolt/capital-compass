# Capital Compass

Monthly budget PWA — log spending by bucket, sync with Google sign-in and Firebase.

**Buckets:** Fixed · Survival · Lifestyle · Buffer · Shield · Wealth

## Local dev

```bash
npm install
cp .env.example .env   # fill VITE_FIREBASE_* from Firebase Console
npm run dev
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Production build → `dist/` |
| `npm test` | Tests |
| `npm run lint` | ESLint |

## Deploy on Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Framework: **Vite** · Build: `npm run build` · Output: `dist`
3. Add all `VITE_FIREBASE_*` env vars from `.env.example` (Production + Preview).
   Keep `VITE_FIREBASE_AUTH_DOMAIN` as your `*.firebaseapp.com` value from Firebase Console.
4. Deploy, then add your Vercel URL to Firebase **Authentication → Authorized domains**.
5. In [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials → your OAuth 2.0 client (Web), add this **Authorized redirect URI** (replace with your domain):

   `https://YOUR_DOMAIN/__/auth/handler`

   The app proxies `/__/auth/*` to Firebase so sign-in works on Safari and installed iOS PWAs.
6. Deploy Firestore rules once: `npx firebase-tools deploy --only firestore:rules`

Do not commit `.env`.

## Stack

React 19 · Vite 8 · Tailwind · Firebase · PWA
