# Capital Compass

Monthly budget PWA — log spending by bucket, sync with Google sign-in and Firebase.

**Buckets:** Fixed · Survival · Lifestyle · Buffer · Shield (emergency) · Wealth (SIP / investments)

## Quick start

```bash
npm install
cp .env.example .env   # fill VITE_FIREBASE_* from Firebase Console
npm run firebase:deploy-rules
npm run dev
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Production build → `dist/` |
| `npm test` | Unit tests |
| `npm run lint` | ESLint |
| `npm run icons` | Regenerate PWA icons |
| `npm run firebase:deploy-rules` | Deploy `firestore.rules` |

## Using the app

1. **Month setup** (gear on Home) — set income and bucket limits.
2. **Log entries** — Out / In / Refund; UPI, Credit Card, or Cash on outflows.
3. **Home** — month summary, bucket progress, today's entries, rollover, card balance.
4. **Ledger** — search and filter; swipe Home ↔ Ledger on phone.
5. **Vault** (header) — JSON backup/restore, CSV export, sign out.

**Offline:** writes queue on device and sync when back online. **Templates** are local to each browser only.

## Stack

React 19 · Vite 8 · Tailwind · Firebase Auth + Firestore · PWA

## Deploy

See [DEPLOY.md](./DEPLOY.md) — Vercel, Firebase authorized domains, PWA install.

## Security

- Never commit `.env`
- Deploy `firestore.rules` before sharing the app
- Add production URLs to Firebase **Authentication → Authorized domains**
