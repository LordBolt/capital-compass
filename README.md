# Capital Compass

Personal finance PWA for monthly spending, budgets, and credit card tracking. Sign in with Google; entries and month setup sync to your Firebase account.

## Features

- **Monthly overview** — inflow, spending, net savings, and budget bars by category (Fixed, Survival, Lifestyle, Irregular, Savings)
- **Month setup** — base income and per-category budget limits; copy limits from last month
- **Transaction ledger** — search, category filters, edit and delete with undo
- **Entry types** — expense, income, and reversal (refund); payment method on outflows (UPI, Credit Card, Cash)
- **Quick templates** — save frequent entries on this device and reuse them when logging (up to 12)
- **Credit card** — running balance and settle-card payments
- **Savings rollover** — move last month’s net savings into this month as income
- **Year insights** — annual stats from the overview
- **Privacy mode** — mask amounts in the UI
- **Light / dark theme**
- **Offline support** — writes queue locally and sync when back online; manual **Sync now** / **Retry**
- **Installable PWA** — phone and desktop

## Using the app

### Month setup (budgets)

Open **Month setup** from the overview (gear on the budget section). Set base income and category limits, then **Save configuration**. All setup screens use a shared bottom sheet on mobile with a scrollable body so long forms are not cut off.

### Sync

| What you see | Meaning |
|--------------|---------|
| Status line under the month stepper | Last successful Firestore sync (e.g. “Synced 2m ago”) |
| `N pending` | Local changes waiting to upload |
| **Offline** banner | No network; saves stay on device |
| **Retry** (top banner) | Push pending changes now |
| **Sync now** (status line) | Same as Retry; shown when offline or pending |

While online, Firestore keeps data live via listeners. When a write fails (offline or network error), it is queued in `localStorage` per account and merged into the UI until it uploads.

- **Automatic:** pending queue flushes when the browser fires `online`.
- **Manual:** tap **Retry** or **Sync now** after you reconnect.
- If you are online with nothing pending, **Sync now** is hidden — there is nothing to push; the listener still refreshes data.

### Quick templates (recurring-style shortcuts)

Templates are **not** scheduled recurring charges. They are one-tap presets for manual logging:

1. **New entry** → fill category and description (amount optional).
2. Tap **Save as template**.
3. Next time, open **New entry** → tap a chip under **Quick templates** → adjust date/amount → save.

Remove a template: **long-press** (or right-click) its chip. Templates live in **this browser only** (`localStorage`); they do not sync across devices.

## Stack

- React 19, Vite 8, Tailwind CSS
- Firebase Auth (Google) + Firestore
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
| `npm test` | Unit tests (Vitest) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run lint` | ESLint |
| `npm run icons` | Regenerate PWA icons from `assets/icons/` |
| `npm run firebase:deploy-rules` | Deploy `firestore.rules` |

## Deploy and install on devices

See **[DEPLOY.md](./DEPLOY.md)** for GitHub, Vercel, Firebase authorized domains, and installing the PWA on iOS, Android, and PC.

## Project layout

```
src/
  App.jsx                      Shell, views, sync UI, modals
  useVault.js                  Firestore listeners + offline pending queue
  TransactionModal.jsx         Add / edit entries, templates
  MonthlyConfigModal.jsx       Month setup (income + budgets)
  SettleModal.jsx              Credit card settlement
  VaultModal.jsx               Backup import/export, sign out
  constants.js                 Categories, colors, payment methods
  hooks/
    useMonthFinance.js         Per-month totals and budget math
    useTheme.js                Light / dark
    usePrivateMode.js          Mask amounts
    useSyncBadge.js            PWA app badge for pending count
  components/
    DashboardPanel.jsx         Overview and budget bars
    LedgerPanel.jsx            Transaction list
    ui/ModalShell.jsx          Shared modal / mobile bottom sheet
    SyncStatusLine.jsx         Last sync + Sync now
    PendingSyncBanner.jsx      Pending count + Retry
    OfflineBanner.jsx          Offline notice
  utils/
    pendingSyncStorage.js      Offline write queue
    entryTemplates.js          Quick templates (local only)
    financeMath.js             Budget and savings calculations
firestore.rules                Per-user data access (deploy to Firebase)
firebase.json                  Firebase CLI config
```

## Data and privacy

| Data | Stored where |
|------|----------------|
| Expenses, month configs | Firestore (`users/{uid}/…`) |
| Pending offline writes | `localStorage` (per uid, this device) |
| Entry templates | `localStorage` (this device only) |
| Theme, private mode, last payment method | `localStorage` |

## Security notes

- Never commit `.env` (it is gitignored).
- Deploy `firestore.rules` before sharing the app with anyone.
- Add your production URL to Firebase **Authentication → Authorized domains**.
