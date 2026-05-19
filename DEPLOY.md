# Deploy Capital Compass

End-to-end guide: local project → GitHub → Vercel → phones and PC.

---

## Before you deploy

Run these locally and fix anything that fails:

```bash
npm install
npm test
npm run build
npm run dev
```

Checklist:

- [ ] `.env` exists locally (not committed)
- [ ] Google sign-in works
- [ ] Add expense, income, and reversal entries
- [ ] **Month Setup** saves income and budget limits; **Copy from Last Month** fills income + limits
- [ ] Credit card **Settle** works
- [ ] **Save as template** on a new entry; template chip appears on the next new entry
- [ ] `npm run firebase:deploy-rules` succeeded at least once

Optional offline check (Chrome DevTools → Network → Offline):

- [ ] Add an entry offline → pending banner and **Sync now** appear
- [ ] Go back online → pending clears (auto or tap **Retry**)

---

## 1. Firebase (one-time + per domain)

### Firestore rules

From the project folder:

```bash
npx firebase login
npm run firebase:deploy-rules
```

Rules live in `firestore.rules` — each user can only read/write their own data under `users/{userId}/`.

### Authorized domains (required for Google sign-in)

Firebase Console → **Authentication** → **Settings** → **Authorized domains** → Add:

| Domain | When |
|--------|------|
| `localhost` | Usually already there |
| `your-app.vercel.app` | After first Vercel deploy |
| Custom domain | If you add one in Vercel |

Without this step, sign-in works locally but fails on the live URL.

---

## 2. GitHub

1. Create a new repository on GitHub (empty, no README).
2. In your project folder:

```bash
git init
git add .
git commit -m "Capital Compass PWA"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

**Do not commit** `.env`. Only `.env.example` goes in the repo.

---

## 3. Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. **Add New Project** → import your repository.
3. Settings (usually auto-detected):

| Setting | Value |
|---------|--------|
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm install` |

4. **Environment variables** — add for Production (and Preview if you want):

| Name |
|------|
| `VITE_FIREBASE_API_KEY` |
| `VITE_FIREBASE_AUTH_DOMAIN` |
| `VITE_FIREBASE_PROJECT_ID` |
| `VITE_FIREBASE_STORAGE_BUCKET` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` |
| `VITE_FIREBASE_APP_ID` |

Use the same values as your local `.env`.

5. Click **Deploy**. Note your URL, e.g. `https://capital-compass.vercel.app`.

6. Add that hostname to Firebase **Authorized domains** (step 1).

7. Redeploy if needed after changing env vars (Vercel → Deployments → Redeploy).

### Custom domain (optional)

Vercel → Project → **Domains** → add your domain, then add that domain to Firebase authorized domains too.

---

## 4. Install as an app (PWA)

Use your **Vercel URL** (not `localhost`) on each device. Same Google account = same Firestore data everywhere.

| Device | How to install |
|--------|----------------|
| **iPhone / iPad** | Safari → open your URL → Share → **Add to Home Screen** |
| **Android** | Chrome → open your URL → menu → **Install app** or **Add to Home screen** |
| **Windows / Mac** | Chrome or Edge → open your URL → install icon in the address bar |

**Note:** Quick entry templates are stored per browser/device. Re-create templates on each install if you use them.

### Icons

Source art lives in `assets/icons/`. Regenerate PWA sizes after changing them:

```bash
npm run icons
```

Commit the updated files under `public/` and `public/icons/`.

---

## 5. After deploy — quick test

On the live URL:

1. Sign in with Google
2. Add an expense and an income entry
3. Open **Month setup** → set income and at least one category limit → save
4. Change month (tap month name → picker, or swipe on phone)
5. **New Entry** → **Save as template** → open **New Entry** again → tap template chip
6. **Year Insights** → change year, tap a month in the grid
7. Confirm sync line shows “Synced …” (under month stepper)
8. **Data Vault** → expand **Export** → download month JSON; **Sign Out** works without opening a submenu
9. Sign in again → data still there
10. Desktop width: **New Entry** appears in the header (not beside Overview/Ledger tabs)

### Offline / sync (optional)

1. Turn on airplane mode or DevTools offline
2. Add an entry → toast mentions offline save; pending banner appears
3. Restore network → pending clears; status line updates

---

## 6. Updating the live app

```bash
git add .
git commit -m "Describe your change"
git push
```

Vercel rebuilds automatically on push to `main`.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Firebase setup screen locally | Copy `.env.example` → `.env` and fill all `VITE_FIREBASE_*` vars |
| Google sign-in fails on Vercel | Add Vercel URL to Firebase authorized domains |
| Permission denied on Firestore | Run `npm run firebase:deploy-rules` |
| Blank page after deploy | Check Vercel build logs; confirm all env vars are set |
| PWA install missing on iOS | Must use Safari, not Chrome in-app browser |
| “Could not sync” banner | Check network; confirm rules deployed; read error text |
| Pending never clears | Tap **Retry** or **Sync now**; stay online; check Firebase console for quota/errors |
| “Still offline” toast after Retry | No connection yet; wait for network |
| Month setup cut off on phone | Update to latest build; modal is centered and scrolls inside |
| Rollover banner won’t return on another month | Dismiss is per month in `cc-rollover-dismissed`. The other month also needs positive last-month savings and no rollover yet |
| Rollover banner won’t return on same month | Expected after dismiss; clear `cc-rollover-dismissed` in localStorage or site data |
| Templates missing on another device | Expected — templates are local-only; save again on each device |

---

## What stays local only

| Item | Notes |
|------|--------|
| `.env` | Secrets and Firebase config for builds |
| `node_modules/` | Reinstall with `npm install` |
| `dist/` | Generated by `npm run build` |
| Entry templates | `localStorage` on each browser — not in Firestore |
| Rollover banner dismissed | `localStorage` (`cc-rollover-dismissed` JSON array) |
| Pending sync queue | Per device until uploaded; then data lives in Firestore |
