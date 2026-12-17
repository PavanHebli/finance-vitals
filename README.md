<div align="center">

<img src="assets/Logo.png" alt="Vitals" width="160" />

# Vitals

**Know what you can spend this week.** A payday budget that turns each paycheck into one number: what's safe to spend until your next payday, after rent, bills and savings.

Free · No bank link · Open source

[![Live App](https://img.shields.io/badge/Live%20App-myfinancevitals.app-4F46E5?style=for-the-badge)](https://myfinancevitals.app/?utm_source=github)
[![License](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=for-the-badge&logo=nextdotjs)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)

</div>

![The Budget page: $559 a week to spend, with bills, a car insurance set-aside and a savings goal](assets/screenshot-budget.png)

---

## What it does

Most budgeting apps are dashboards: categories, charts, and a lot of upkeep. Vitals answers one question instead: **how much can I spend this week without hurting next week?**

- **Five questions to set up:** take-home pay, how often you're paid (every 2 weeks, twice a month, monthly), next payday, rent, and bills. About a minute.
- **One number:** what you can spend each week until your next payday.
- **Costs that don't come every month** (car insurance, yearly renewals, gifts): give the cost and the due date, and Vitals spreads what's still needed over the paychecks before it's due. "Mark as paid" when the bill comes.
- **Goals** that build up each paycheck, with an optional target.
- **Add paydays to your calendar** in one click, so you remember to check in.
- **A health score** out of 100 from four checks (what's left after everything, share of pay going to loans, how long savings would last, share of pay going to rent), with a plain-words AI story explaining it.
- **A chat** that answers questions about your numbers and the app ("why didn't my score change when I raised a bill?"). It only talks about money and Vitals.

**Left out on purpose:** spending categories, logging every purchase, and bank linking. Less automatic, but nothing to keep up with and nothing to trust a server with. Without an account nothing is saved; sign in to keep your budget and see it on the phone app.

Try the demo on the home page, no account needed: **[myfinancevitals.app](https://myfinancevitals.app/?utm_source=github)**

![The home page demo: type your pay, rent and bills and see the weekly number](assets/screenshot-home.png)

---

## How the numbers work

All math is done in code, shared by the website and the phone app ([`packages/shared`](packages/shared/src)). The AI explains the numbers; it never calculates them.

**The weekly number**

```
bills per paycheck  = monthly amount × 12 ÷ paychecks per year   (26, 24 or 12)
spending money      = paycheck − bills − goals − set-asides
weekly number       = spending money × paychecks per year ÷ 52
```

**Once-in-a-while costs**

```
set aside per paycheck = (cost − already set aside) ÷ paychecks left before the due date
```

A payday on the due date itself doesn't count: that money arrives too late to pay the bill.

**The health score**

Each check earns 0, 10, 18 or 25 points; the four add up to a score out of 100. The rules live in one place, [`api/core/health.py`](api/core/health.py). The plan's per-paycheck amounts are converted to monthly amounts before scoring.

| Check | Full marks (25) | 18 | 10 | 0 | Based on |
|-------|-----------------|----|----|---|----------|
| **What's left after everything** (savings rate) | ≥ 20% | 10–20% | 0–10% | below 0% | 50/30/20 rule |
| **Share of pay going to loans** (debt-to-income) | ≤ 10% | 10–20% | 20–43% | > 43% | Common lender guidelines |
| **How long savings would last** (emergency fund) | ≥ 6 months | 3–6 | 1–3 | < 1 month | Fidelity / Vanguard |
| **Share of pay going to rent** (housing) | ≤ 25% | 25–35% | 35–50% | > 50% | HUD affordability (30%), on take-home |

- With less than one month of savings, the score is capped at 50, whatever the other checks say.
- Ratios use **take-home pay**, not gross: stricter than a lender, but it's the money bills are actually paid from.
- Loan and credit card payments are bills marked as loans, so they're typed once and can't be counted twice.

The reasoning behind these choices, including the ones that turned out wrong, is in [DECISIONS.md](DECISIONS.md).

---

## The AI parts

- **The story:** a short, plain-words explanation of the score, using the plan's real numbers (per paycheck, weekly spending). Rewritten only when the numbers change.
- **The chat:** a small classifier labels each question first, and only the matching instructions are added to the prompt. Off-topic requests (code, essays, trivia, "ignore your instructions") get a fixed reply **without calling the main model**. The chat also gets an app guide ([`api/core/app_guide.py`](api/core/app_guide.py)) describing every screen and calculation, separately for the website and the phone.
- **Tested:** [`api/check_chat_scope.py`](api/check_chat_scope.py) runs 31 questions (answer / app / refuse) through the real classifier after any prompt change.
- **Providers:** OpenAI, Anthropic, Groq or Gemini, chosen by configuration.

---

## Also in the app

- **Check my score:** a quick score from five typed monthly numbers, without a budget, with a What-If simulator.
- **Bank statement import:** upload PDF statements; transactions are categorised to fill in the score form.
- **Progress:** score history over time.
- **Export:** a PDF report, and an encrypted `.vit` snapshot file (Fernet) for keeping your data without an account.
- **Phone app (Expo, in progress):** the same budget, plus a payday check-in and payday notifications. Not in the App Store yet.

---

## Running locally

### Prerequisites

- Node.js 18+
- Python 3.11+

### 1. Backend (FastAPI)

Use a dedicated virtual environment. Running `uvicorn` from a system or Anaconda base Python can pick up an old Pydantic v1 and break request parsing with a confusing error.

```bash
cd api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Create `api/.env`:

```env
HOSTED_API_KEY             = "your-openai-or-groq-key"
HOSTED_PROVIDER            = "openai"          # openai | groq | anthropic | gemini
SHOW_API_INPUT             = false             # false = hosted key, true = user brings their own
SUPABASE_URL               = ""                # needed for accounts, analytics, feedback
SUPABASE_KEY               = ""                # anon key
SUPABASE_SERVICE_ROLE_KEY  = ""                # only for account deletion; server-side only
ENABLE_LOGGING             = false
```

```bash
uvicorn main:app --reload --port 8000
```

### 2. Website (Next.js)

Run `npm install` from the **repo root** (it's an npm workspace: `web` and `packages/shared`).

```bash
npm install
cd web
```

Create `web/.env.local` (copy from `web/.env.example`):

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_ANALYTICS_ENABLED=false
NEXT_PUBLIC_ENV=dev
NEXT_PUBLIC_SUPABASE_URL=""
NEXT_PUBLIC_SUPABASE_ANON_KEY=""
```

Without the Supabase variables everything works as a guest; only sign-in needs them.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 3. Database (Supabase)

The schema lives in `supabase/migrations/`, which is not tracked in git. Run the `.sql` files in order in your own Supabase project's SQL editor.

### Tests

```bash
bash packages/shared/test.sh                 # budget, pay schedule and score math
cd api && .venv/bin/python check_chat_scope.py   # chat guardrail (uses your API key, costs a few cents)
```

---

## Project structure

```
api/              FastAPI: scoring (core/health.py), AI story and chat (core/narrative.py, core/chat.py),
                  the chat's app guide (core/app_guide.py), PDF import and export, accounts
web/              Next.js 14 website: home demo, Budget (app/budget), score, progress, chat
mobile/           Expo app for iPhone: Budget / Score / Progress / Me tabs, payday check-in
packages/shared/  TypeScript shared by web and mobile: pay schedules, the pay cycle,
                  over-allocation, plan-to-score conversion, API calls, with tests
tests/            Python tests and snapshot tools
DECISIONS.md      Product decisions and their trade-offs
TODO.md           What's built, what's next
```

**Stack:** Next.js 14, TypeScript, Tailwind, Zustand · FastAPI (Python) · Expo / React Native · Supabase (auth and Postgres) · Railway (hosting).

---

<div align="center">

MIT License · Built by [Pavan Hebli](https://github.com/PavanHebli)

</div>
