# Vitals — Roadmap

What's built, what's next, and what was decided against. The reasoning behind each choice is in `DECISIONS.md`.

**How this file works**
- Every item is sized to be **one small PR** (a branch off `main`, reviewed, merged). Bigger items are split into lettered steps.
- When an item is done, mark it ✅ in the same PR, with the PR number.
- Status: ⬜ not started · 🔄 in progress · ✅ done

---

## Now

| ID | Item | Status |
|----|------|--------|
| W5 | **Chat guardrails and app guide:** money-and-app-only chat with an off-topic gate in code, an app guide for web and phone (`api/core/app_guide.py`), the same monthly expenses as the score, plain-text math on display, guardrail test script (`api/check_chat_scope.py`) | 🔄 branch `chat-guardrails-guide` |
| W6 | **Payday check-in on the web:** "It's payday" banner on Budget, confirm the amount that landed, this paycheck's bills / set-asides / goals / spending money, "Move $X to savings", then start the paycheck (same shared logic as the phone) | ⬜ |
| B6 | **Over-allocation choices** (phone, then web): when the plan is more than the paycheck, offer shrink goals evenly / take it from spending money / start smaller, each with a preview. The shared logic is done (PR #25) | ⬜ |

### Small fixes

| ID | Item | Status |
|----|------|--------|
| F1 | Readable error when the API can't be reached (today the score card shows "Failed to fetch") | ⬜ |
| F2 | Phone: Clear all data should also clear the pay schedule (the web already does) | ⬜ |
| F3 | Web: decide on bank statement import. `ImportPDFModal.tsx` is unused since the envelope planner was removed: either bring import to the new Budget or delete it | ⬜ |
| F4 | Score card hints: "Updated just now" after a change, and a short note when a bill change doesn't move the score (see `DECISIONS.md` → the score) | ⬜ |
| F5 | Re-source the 43% debt line in `api/core/export_pdf.py` (still cites the old CFPB rule; the rest of the app says "common lender guideline") | ⬜ |
| F6 | Test sign-in and sync between the website and the phone on the live site | ⬜ |
| F7 | "Add paydays to my calendar" on Budget, from the saved pay schedule (all three schedules); the event opens Budget | ✅ |

---

## Next: the iPhone app on the App Store

| ID | Item | Status |
|----|------|--------|
| C1 | Apple Developer account ($99/yr) | ⬜ |
| C2 | TestFlight build for testing | ⬜ |
| C3 | Store name ("Vitals" alone is likely taken; e.g. "Vitals: Payday Budget") | ⬜ |
| C4 | Real icon and splash (the splash still uses the Expo template blue `#208AEF`) | ⬜ |
| C5 | EAS Build production profile and env vars (API URL, Supabase URL, anon key) | ⬜ |
| C6 | Store listing: screenshots, description, privacy policy URL, Apple privacy label, "not financial advice" | ⬜ |
| C7 | Review checks: Sign in with Apple works; account deletion works inside the app | ⬜ |
| C8 | App Store release | ⬜ |
| D2 | "Get the app" link in the web header, once the listing is live | ⬜ |

Android (Google Play) comes after iOS.

---

## Later

Features that fit the payday plan, roughly in order.

| ID | Item | What + why | Status |
|----|------|-----------|--------|
| L1 | **Borrow from a goal** | "Use money from Car fund" → pay it back (default) / push the date / shrink the goal, each with a preview. A cushion covering a surprise is shown as a win | ⬜ |
| L2 | **Surprise log** | One question at the check-in: "anything unexpected?" A repeated kind of surprise → offer a set-aside for it | ⬜ |
| L3 | **Short-paycheck fill order** | When a paycheck is smaller than planned: bills → cushion → set-asides due soonest → goals → spending money | ⬜ |
| L4 | **Payday recap** | The AI story becomes "what changed since last payday", by exactly how much, and one move | ⬜ |
| L5 | **Check-in streak** | Consecutive paydays checked in | ⬜ |
| L6 | **Housing weight down** | Show housing as context and reduce its weight in the score (many people can't change rent this year). Decide the new weights in a short note first | ⬜ |
| L7 | **Credit card question** | "Do you pay your card in full every month?" → yes: it's spending money; no: a loan bill | ⬜ |
| L8 | **Where your money lives** | A manual list of accounts (checking, savings, 401(k), IRA, HSA, debts) with balances updated at check-ins; goals can name their account | ⬜ |
| L9 | **Step up at a raise** | When take-home goes up, offer to move part of the raise into goals | ⬜ |
| L10 | **Email payday reminder** | For web-only users (the phone already has push reminders) | ⬜ |
| L11 | **CSV export** | Plain CSV next to the encrypted file and PDF | ⬜ |
| L12 | **Shareable result card** | "I can safely spend $X a week" as an image with a link | ⬜ |
| L13 | **One-click self-hosting** | Railway template + Docker Compose + a short guide | ⬜ |
| L14 | **Waking-hours rule for reminders** | Payday reminders fire at 9 AM in the pay time zone, which can land at night when travelling | ⬜ |

---

## Housekeeping

| ID | Item | Status |
|----|------|--------|
| H1 | Update the Anthropic model strings in `api/core/chat.py` (`claude-opus-4-6`; the classifier too) and the pinned `anthropic` SDK (0.40) | ⬜ |
| H3 | Delete Expo template leftovers in `mobile/` (`LICENSE`, `README.md`, `scripts/`, `use-color-scheme.web.ts` if unused) | ⬜ |
| H4 | `npm audit` review for web and mobile (no `--force`) | ⬜ |
| H6 | README: describe the payday plan, screenshots, the stack, and self-hosting | ✅ (self-hosting guide still to come, L13) |
| H7 | Delete merged or stale branches (`nextjs-fastapi-prod`, `PROD_railway_Streamlit`, `payday-reminder`, `mobile-plan-screen`, `mobile-rich-text`, `shared-over-allocation`, `shared-pay-cycle`, `web-plan-store`) | ⬜ |
| H8 | GitHub settings: require a PR to merge into `main`; auto-delete merged branches | ⬜ |
| H9 | Fix `setup.sh` (root `npm install` for the workspace, mention mobile) and add `CONTRIBUTING.md` | ⬜ |
| H2 | Remove unused `section*_visible` fields from the web form state | ✅ |
| H5 | Unit tests for the shared money logic (`packages/shared/tests`, 47 tests); screen tests later | ✅ shared |

---

## Decided against

| Item | Reason |
|------|--------|
| Bank linking (Plaid) | Per-connection cost, unsettled open-banking rules, and the liability of storing bank access. SimpleFIN is the cheaper path if it's ever needed |
| AI personas ("tough love") | Harsh framing works against people who already avoid looking at their money |
| Insurance plan finder | Affiliate and regulatory distraction from the core job; the chat still answers insurance questions |
| User-configurable metric weights | Adds complexity for beginners; the defaults are improved instead (L6) |
| Couples / shared budgets | A large feature set, well served elsewhere |
| A separate goal tracker | Covered by goals in the plan |
| "Travel = X% of income" style suggestions | No real source; trips are planned from their cost |
| Percent-of-pay envelopes and the "Float" card | Replaced by the payday plan (bills, set-asides, goals, spending money) |
| Chat for anything beyond money and the app | Out of scope; an off-topic gate refuses it |
| Charts in the chat | Nice, not core to the payday job |
| Gig / irregular income features | A real need, but it needs income smoothing, which deserves its own design |

---

## Done

**The payday plan (Nov 2026)**
- Shared logic with tests: pay schedules, item kinds, the pay cycle, over-allocation, plan-to-score conversion (PRs #20–#25)
- Phone: setup (#26, #27), plan screen and editors (#28, #29), payday check-in (#30), payday push reminder (#31), score in monthly amounts with loan payments as bills (#32), once-in-a-while costs with Mark as paid (#36)
- Website: the payday plan replaced the envelope planner as Budget, with setup, editors, set-asides and the score card (#37)
- Home page: a live, no-signup demo of the weekly number that carries straight into setup (#35)
- AI story in plain words, using the plan's numbers; bold and lists render on the phone (#34)
- One What-if place on the phone (the Score tab) instead of two (#33)

**Website (Next.js + FastAPI on Railway)**
- Landing page, Terms and Privacy pages
- Check my score: a progressive form with expense hints, metric citations and an example-numbers button
- Health score (4 metrics, partial scoring), plain-language labels, AI story (streamed), What-if simulator
- Vitals Chat: classifier, per-topic prompts, conversation summaries, tool calls for what-if math, emotional awareness
- Snapshots (encrypted `.vit` file), progress charts, score change, PDF export, bank statement PDF import with review
- Accounts and data on Supabase: profiles, budget, goals, pay schedule, history; guests in memory only
- Analytics events with dev/prod tagging; feedback page

**Phone (Expo) and monorepo**
- `packages/shared` (types, API calls, money logic) used by the website and the phone
- Expo app: sign-in (email, Google, Apple), Budget / Score / Progress / Me tabs, score form, chat, statement import, payday reminder, history sync, themes and dark mode
- Railway deploys from `main`; the website builds from the repo root with npm workspaces
