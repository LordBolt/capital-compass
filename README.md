# Capital Compass

Personal finance PWA for tracking monthly spending by bucket. Sign in with Google; entries and month setup sync to your Firebase account.

## Features

- **Home** — month summary, budgets, today's entries, quick add, year insights, rollover, and card balance
- **Ledger** — full month list with search and category filters
- **Buckets** — Fixed, Survival, Lifestyle, Buffer, Shield (emergency fund), and Wealth (SIP / investments)
- **Month setup** — base income and per-bucket limits; copy from last month
- **Entry types** — Out, In, Refund; payment method on outflows (UPI, Credit Card, Cash)
- **Quick templates** — save frequent entries on this device (up to 12, local only)
- **Credit card** — running balance and settle-card payments
- **Savings rollover** — move last month's surplus into this month (dismissible per month)
- **Year Insights** — yearly spend, bucket breakdown, monthly bar chart, highlights
- **Privacy mode** — mask amounts in the UI
- **Light / dark theme**
- **Offline support** — writes queue locally and sync when back online
- **Installable PWA**

## Navigation

| Action | Phone | Desktop (md+) |
|--------|-------|-----------------|
| Home / Ledger | Bottom tabs | Tabs under header |
| New Entry | Center **+** on tab bar | **New Entry** in header |
| Data Vault | Archive icon in header | Same |
| Swipe | Home ↔ Ledger | N/A |

## Home screen

Top to bottom:

1. **MoneyHero** — left this month, in/out, spend ratio
2. **Year Insights** — opens annual summary modal
3. **Rollover banner** — if last month had surplus (dismissible)
4. **Card balance** — if credit card debt exists
5. **Budgets** — collapsible bucket bars, settings gear, proportional/bucket toggle
6. **Quick Add** — template chips
7. **Today** — today's entries (current month only)

Open **Month Setup** from the budgets gear icon. Set **Base Income** and **Category Limits**, then **Save Configuration**.

## Ledger

Search by description or category. Tap a bucket on Home to filter the ledger by that category. Swipe entries are grouped by date.

## Year Insights

- **Year Spent** with net left/short for the year
- **Where It Went** — bucket breakdown with bars
- **Monthly Spend** — 12-bar chart; tap a bar to jump to that month
- **Highlights** — best savings month and heaviest spend month

## Sync

Status line under the month stepper shows last sync time, pending count, or offline state.

| Status | Meaning |
|--------|---------|
| Synced Xm ago | Last successful Firestore sync |
| N pending | Local changes waiting to upload |
| Offline | No network; saves stay on device |
| Sync Now | Push pending changes (shown when offline or pending) |

While online, Firestore listeners keep data live. Failed writes queue in `localStorage` per account and merge into the UI until uploaded.

- **Automatic:** pending queue flushes on `online`
- **Manual:** tap **Sync Now** after reconnecting

## Quick templates

Templates are one-tap presets, not recurring charges:

1. **New Entry** → fill category and description
2. Tap **Save as Template**
3. Next time, tap a chip under **Quick Templates**

Remove a template: long-press its chip. Templates live in **this browser only**; they do not sync.

## Savings rollover

If last month had positive net savings, a **Move Here** banner appears. Tap **X** to dismiss for that month only. Dismissing does not move the balance. Stored in `localStorage` (`cc-rollover-dismissed`).

## Data Vault

Header archive icon. Export/import JSON and CSV, install help, sign out.

## Stack

- React 19, Vite 8, Tailwind CSS
- Firebase Auth (Google) + Firestore
- PWA via `vite-plugin-pwa`

## Local setup

```bash
npm install
cp .env.example .env
```

Fill all `VITE_FIREBASE_*` values from [Firebase Console](https://console.firebase.google.com/) → Project settings → Your apps.

Deploy Firestore rules (first time):

```bash
npx firebase login
npm run firebase:deploy-rules
```

Run locally:

```bash
npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Preview production build |
| `npm test` | Unit tests (Vitest) |
| `npm run test:watch` | Vitest watch mode |
| `npm run lint` | ESLint |
| `npm run icons` | Regenerate PWA icons |
| `npm run firebase:deploy-rules` | Deploy `firestore.rules` |

## Deploy

See [DEPLOY.md](./DEPLOY.md) for GitHub, Vercel, Firebase domains, and PWA install steps.

## Project layout

```
src/
  App.jsx                 Shell, views, sync, modals
  useVault.js             Firestore + offline pending queue
  TransactionModal.jsx    New / edit entry, templates
  MonthlyConfigModal.jsx  Month setup
  SettleModal.jsx         Credit card settlement
  VaultModal.jsx          Export, import, sign out
  constants.js            Categories, colors, messages
  navViews.js               Home / Ledger tab ids
  hooks/
    useMonthFinance.js    Per-month totals and budget math
    useTheme.js           Light / dark
    usePrivateMode.js     Mask amounts
    useSyncBadge.js       PWA badge for pending count
  components/
    TodayPanel.jsx        Home screen
    LedgerPanel.jsx       Transaction list
    YearInsightsModal.jsx Annual summary
    MoneyHero.jsx         Month summary card
    ui/ModalShell.jsx     Centered modal shell
  utils/
    pendingSyncStorage.js Offline write queue
    entryTemplates.js     Quick templates (local)
    yearStats.js          Year aggregates
    financeMath.js        Budget and savings math
firestore.rules           Per-user data access
```

## Data and privacy

| Data | Stored where |
|------|----------------|
| Expenses, month configs | Firestore (`users/{uid}/…`) |
| Pending offline writes | `localStorage` (per uid, per device) |
| Entry templates | `localStorage` (per device) |
| Rollover dismissed | `localStorage` (`cc-rollover-dismissed`) |
| Theme, private mode, budget display mode | `localStorage` |

## Security

- Never commit `.env`
- Deploy `firestore.rules` before sharing the app
- Add production URLs to Firebase **Authentication → Authorized domains**
