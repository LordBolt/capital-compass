# Deploy Capital Compass

Local project → GitHub → Vercel → install on your devices.

## Before you deploy

```bash
npm install
npm test
npm run build
npm run dev
```

Checklist:

- [ ] `.env` exists locally (not committed)
- [ ] Google sign-in works
- [ ] Add expense, income, and refund entries
- [ ] Month Setup saves income and limits; Copy from Last Month works
- [ ] Credit card Settle works
- [ ] Save as Template on a new entry; chip appears on next New Entry
- [ ] `npm run firebase:deploy-rules` succeeded at least once

Optional offline check (Chrome DevTools → Network → Offline):

- [ ] Add an entry offline → pending count and Sync Now appear
- [ ] Go online → pending clears (auto or tap Sync Now)

---

## 1. Firebase

### Firestore rules

```bash
npx firebase login
npm run firebase:deploy-rules
```

Rules in `firestore.rules`: each user reads/writes only `users/{userId}/…`.

### Authorized domains

Firebase Console → **Authentication** → **Settings** → **Authorized domains**:

| Domain | When |
|--------|------|
| `localhost` | Usually present already |
| `your-app.vercel.app` | After first Vercel deploy |
| Custom domain | If you add one in Vercel |

Without this, sign-in works locally but fails on the live URL.

---

## 2. GitHub

```bash
git init
git add .
git commit -m "Capital Compass PWA"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Do not commit `.env`. Only `.env.example` goes in the repo.

---

## 3. Vercel

1. [vercel.com](https://vercel.com) → sign in with GitHub
2. **Add New Project** → import repository
3. Settings:

| Setting | Value |
|---------|--------|
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm install` |

4. **Environment variables** (Production and Preview):

| Name |
|------|
| `VITE_FIREBASE_API_KEY` |
| `VITE_FIREBASE_AUTH_DOMAIN` |
| `VITE_FIREBASE_PROJECT_ID` |
| `VITE_FIREBASE_STORAGE_BUCKET` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` |
| `VITE_FIREBASE_APP_ID` |

Same values as local `.env`.

5. **Deploy**. Note the URL (e.g. `https://capital-compass.vercel.app`).
6. Add that hostname to Firebase authorized domains.
7. Redeploy after env var changes if needed.

### Custom domain (optional)

Vercel → **Domains** → add domain → add to Firebase authorized domains too.

---

## 4. Install as PWA

Use your **Vercel URL** (not `localhost`). Same Google account = same data everywhere.

| Device | Steps |
|--------|-------|
| iPhone / iPad | Safari → your URL → Share → **Add to Home Screen** |
| Android | Chrome → your URL → **Install app** or **Add to Home screen** |
| Windows / Mac | Chrome or Edge → install icon in address bar |

Quick templates are per browser. Re-create on each device if you use them.

### Icons

Source: `assets/icons/`. Regenerate after changes:

```bash
npm run icons
```

Commit updated files under `public/` and `public/icons/`.

---

## 5. Post-deploy test

On the live URL:

1. Sign in with Google
2. Add an expense and income entry
3. Month Setup → set income and a bucket limit → save
4. Change month (tap month name in stepper)
5. New Entry → Save as Template → New Entry again → tap template chip
6. Year Insights → change year → tap a bar in Monthly Spend
7. Sync line shows "Synced …" under month stepper
8. Data Vault → Export → month JSON; Sign Out works
9. Sign in again → data persists
10. Desktop: **New Entry** in header; Home/Ledger tabs visible

### Offline (optional)

1. Airplane mode or DevTools offline
2. Add entry → offline toast; pending appears
3. Restore network → pending clears

---

## 6. Updates

```bash
git add .
git commit -m "Describe your change"
git push
```

Vercel rebuilds on push to `main`. Installed PWAs show **Update Available** when a new service worker is ready; tap to reload.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Firebase setup screen locally | Copy `.env.example` → `.env`; fill all `VITE_FIREBASE_*` |
| Google sign-in fails on Vercel | Add Vercel URL to Firebase authorized domains |
| Permission denied on Firestore | Run `npm run firebase:deploy-rules` |
| Blank page after deploy | Check Vercel build logs; confirm env vars |
| PWA install missing on iOS | Use Safari, not an in-app browser |
| Pending never clears | Tap Sync Now; stay online; check Firebase quota |
| Rollover banner won't return | Dismiss is per month in `cc-rollover-dismissed` |
| Templates missing on another device | Expected; templates are local only |
| Sign-in loops in installed PWA | Open in phone browser, sign in, then reopen app |

---

## Local only (never deploy)

| Item | Notes |
|------|--------|
| `.env` | Firebase config for builds |
| `node_modules/` | `npm install` restores |
| `dist/` | `npm run build` output |
| Entry templates | `localStorage` per browser |
| Rollover dismissed | `localStorage` |
| Pending sync queue | Per device until uploaded |
