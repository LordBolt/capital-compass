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
4. Deploy, then add your Vercel URL to Firebase **Authentication → Authorized domains**.
5. Deploy Firestore rules once: `npx firebase-tools deploy --only firestore:rules`

Do not commit `.env`.

## Stack

React 19 · Vite 8 · Tailwind · Firebase · PWA
