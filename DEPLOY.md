# Deploy

Local → GitHub → Vercel. Use the live URL for PWA install (not `localhost`).

## Before first deploy

```bash
npm test && npm run build
npm run firebase:deploy-rules
```

Confirm Google sign-in, entries, month setup, and Vault export work locally.

## Firebase

1. **Rules:** `npm run firebase:deploy-rules` (users can only access `users/{uid}/…`).
2. **Authorized domains** (Authentication → Settings): add your Vercel URL after first deploy (`*.vercel.app` or custom domain). Without this, sign-in fails in production.

## Vercel

1. Import the GitHub repo.
2. Framework: **Vite** · Build: `npm run build` · Output: `dist`
3. Add all `VITE_FIREBASE_*` env vars (same as `.env`). Apply to Production and Preview.
4. Deploy → copy URL → add to Firebase authorized domains.

Do not commit `.env`.

## PWA install

| Platform | How |
|----------|-----|
| iOS | Safari → Share → Add to Home Screen |
| Android | Chrome → Install app |
| Desktop | Chrome/Edge → install in address bar |

Regenerate icons after asset changes: `npm run icons` (commit `public/icons/`).

## Updates

Push to `main` — Vercel rebuilds. Installed PWAs prompt **Update Available** when a new service worker is ready.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Firebase setup screen | Fill all `VITE_FIREBASE_*` in `.env` / Vercel |
| Sign-in fails on live URL | Add Vercel hostname to Firebase authorized domains |
| Permission denied | Run `npm run firebase:deploy-rules` |
| Blank page | Check Vercel build logs and env vars |
| Pending sync stuck | Tap Sync Now; stay online |
| Sign-in loops in installed PWA | Sign in via phone browser first, then reopen app |
| Templates missing on another device | Expected — templates are per-browser |
