# Forge Journal

A trading journal for prop-firm traders: log trades, review each day,
follow playbook rules, sync MetaTrader 5 accounts, and track the limits
prop firms actually judge you on.

Live app: https://forgejournal.netlify.app

## What's inside

- **Trades** — manual entry, CSV import (comma or semicolon, re-imports
  don't duplicate), CSV export, screenshots, tags/confluences, grading
- **Day View** — calendar P&L, day cards, preparation and end-of-day recap
  templates, session log, day notes
- **Dashboard & Reports** — win rate, profit factor, expectancy, equity
  curve, drawdown, streaks, per-pair and session breakdowns
- **Playbooks** — setups with rule checklists; each trade snapshots the
  rules you followed
- **Backtest & Replay** — bar-by-bar replay and backtest trades logged into
  the same journal
- **Challenges** — streak, days, profit, win-rate, discipline and
  psychology targets evaluated against your real trades
- **MT5 sync** — connect with a read-only investor password via MetaApi
- **AI mentor** — coaching grounded in your journal numbers (Anthropic API,
  proxied through a Netlify function so the key never reaches the browser)
- **Spaces** — a small community feed for sharing trade ideas
- Light/dark themes, accent colours, responsive phone layout

## Tech

React 18 (Create React App) · Tailwind CSS · Firebase Auth, Firestore and
Storage · Netlify hosting + functions (`mentor`, `mt5`, `candles`,
`stripe-checkout`, `stripe-session`) · Chart.js

## Run locally

```bash
npm install
npm start        # dev server on http://localhost:3000
npm test         # unit tests (analytics)
npm run build    # production build into build/
```

The Firebase web config lives in `src/firebase.js` (public by design;
access is controlled by `firestore.rules` and `storage.rules` — compare
with the live Firebase console before deploying rules).

## Environment variables (Netlify)

| Variable | Used by |
| --- | --- |
| `ANTHROPIC_API_KEY` | AI mentor function |
| `FIREBASE_SERVICE_ACCOUNT` | MT5 + Stripe functions (service-account JSON) |
| `METAAPI_TOKEN` | MT5 sync (or Firestore `mt5Config/secrets`) |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_ULTRA` | Stripe checkout |
| `REACT_APP_STRIPE_PUBLISHABLE_KEY`, `REACT_APP_STRIPE_PRICE_PRO`, `REACT_APP_STRIPE_PRICE_ULTRA` | Pricing page |

Without the Stripe variables the pricing page shows "coming soon" instead
of failing. A Stripe webhook for renewals/cancellations is still TODO.

## Deployment

Netlify builds from `main`: build command `npm run build`, publish
directory `build`, functions in `netlify/functions` (see `netlify.toml`).
The build runs with CI warnings as errors — keep lint at zero.
