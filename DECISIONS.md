# Vitals — Product Decisions

Vitals is a personal project: a payday budgeting app for the web and iPhone, built end to end by one developer. This file explains the thinking behind it: the problem, the principles every feature is checked against, the main decisions, and what each one costs. Where an early decision turned out wrong, it says what replaced it.

---

## Contents

1. [The problem](#1-the-problem)
2. [Who it is for](#2-who-it-is-for)
3. [Design principles](#3-design-principles)
4. [The score](#4-the-score)
5. [The quick score form](#5-the-quick-score-form)
6. [The AI's role](#6-the-ais-role)
7. [From budget planner to payday plan](#7-from-budget-planner-to-payday-plan)
8. [Web and phone](#8-web-and-phone)
9. [Trust and data](#9-trust-and-data)
10. [How it is built](#10-how-it-is-built)
11. [What Vitals isn't](#11-what-vitals-isnt)
12. [Decision log](#12-decision-log)

---

## 1. The problem

**First framing:** most personal finance tools are built for people who already understand money. They show ratios and charts and assume you know what "good" looks like. The people who most need help never learned it.

That led to a diagnostic: enter a few numbers, get a score out of 100 and a plain-English explanation. It was useful once, but it gave no reason to come back. A score changes slowly, and nothing in your life prompts you to check it.

**Sharper framing:**

> When your paycheck lands, you can't tell how much of it is really free to spend. Rent and bills are obvious; car repairs, annual renewals and real surprises aren't, so they end up on a credit card.

This is better because it names a **recurring moment** (payday), a **concrete failure** (the surprise that lands on a card), and a question people actually ask: "how much can I spend until payday?" Nobody searches for "an app for people with low financial literacy". The literacy point doesn't go away; it becomes a design rule.

---

## 2. Who it is for

**Designed for:** people roughly 22–35 who rent, are paid on a regular schedule, have little or no cushion, and either never budgeted or gave up.

**Not for, on purpose:**

| Group | Why not |
|---|---|
| Couples managing shared money | A large feature set, and well served elsewhere |
| Zero-based budgeting enthusiasts | They want every dollar assigned daily; Vitals asks for a minute per paycheck |
| Investors tracking portfolios | Needs live holdings and prices |
| Gig / irregular income | A real need, but it needs income smoothing, which deserves its own design |

Saying no to these keeps the product small enough to be simple.

---

## 3. Design principles

Every feature is checked against these:

1. **Plain words, not finance terms.** "How much of your pay you keep", not "savings rate". If a word needs a glossary, it doesn't go in the UI.
2. **One clear next step, not a dashboard.** The page should say what to do, with real dollar amounts.
3. **Code computes, AI explains.** Every number comes from deterministic code. The AI turns numbers into sentences and never invents one.
4. **Ask for the minimum.** Never block a result on missing fields. A rough answer now beats a precise answer nobody finishes.
5. **Honest over flattering.** A score that makes people feel good but misreads their situation is worse than no score.
6. **One meaning per field.** If a user can't tell what to type, the numbers will be wrong, and so will everything built on them.
7. **Trust is the product.** No bank link, open code, and an exact account of what data goes where.
8. **A minute per paycheck, not daily upkeep.** Data entry is the main reason people abandon money apps.

---

## 4. The score

### Why a score at all

Scores are easy to dismiss as gimmicks. The reason to keep one is **calibration**: people often misjudge where they stand, and a clear number corrects that faster than any explanation. But the score is a check-up, not the headline. The headline is the weekly spending number and what to do next.

### Four metrics, equal weight

| Metric | What Vitals calls it | Full marks | Danger |
|---|---|---|---|
| Savings rate | What's left after everything | ≥ 20% | spending + debt payments exceed pay |
| Debt-to-income | Share of pay going to loans | ≤ 10% | > 43% |
| Emergency fund | How long savings would last | ≥ 6 months | < 1 month |
| Housing | Share of pay going to rent | ≤ 25% | > 50% |

Each metric is worth up to 25 points in four steps (0, 10, 18, 25). Equal weights are easy to explain: "each counts for up to 25 points". Thresholds come from common guidance (the 50/30/20 rule, lender guidelines, 3–6 months of savings, housing affordability standards). All of them live in one place in the code (`api/core/health.py`), and every screen that quotes them follows it.

### Decisions and trade-offs

- **Take-home pay, not gross.** Lenders use gross income. Vitals uses what actually lands in your account, because that is what rent and debt are paid from. *Cost:* stricter than a lender. Intentional, and stated in the app.
- **No cushion caps the score at 50.** Debt and housing are "less is better" ratios, so someone with no debt and cheap rent earned half the points even with $0 saved. That made a person one surprise away from trouble look "Fair". Now, under one month of savings, the score can't go above 50. *Cost:* the score jumps instead of rising smoothly. Accepted, because it's easy to explain and makes the first month of savings the obvious goal.
- **What you keep is measured after debt payments.** An earlier version measured savings before debt payments, so the page could say "you keep 15%" next to "$120 left over". When the app's own numbers disagree, users stop trusting all of them, and the AI can't explain the gap either. *Cost:* scores drop for people with debt, and debt now affects two metrics. Accepted: the two metrics answer different questions (how heavy is the debt vs what's left at month end).
- **The emergency fund counts loan payments as part of a month's costs.** Loan payments don't stop when a paycheck does, so leaving them out overstated how long savings would last.
- **The score is computed in monthly amounts.** The budget is per paycheck, but debt and savings are monthly ideas. An early version scored $2,000 every two weeks as $2,000 a month, which made debt look twice as heavy as it was. Everything is now converted with the pay schedule before scoring.
- **Changing a bill often doesn't move the score, on purpose.** A bigger bill means less spending money, and both are money that leaves. The score moves when pay, rent, loan payments, goals, or savings change. The app and the chat both explain this, because it looks like a bug the first time.
- **Every metric can be opened.** It shows the value, the points, and where the number came from. A metric that is silently wrong while saying "Good" is worse than one that says "not answered".
- **Not borrowed authority.** The score is Vitals' own four-metric method and doesn't imply a link to any industry score or regulator.

---

## 5. The quick score form

"Check my score" is a short form for anyone who wants a score without building a budget.

- **Five numbers, always visible:** take-home pay, rent, everything else you spend, monthly debt payments, money saved. Rough guesses are welcome. Everything else (a spending breakdown, extra income, profile questions) is collapsed and optional.
- **The three outflows never overlap.** An earlier form had "total spending, including rent" next to a separate rent box. People couldn't tell what to type. Now: rent; everything else (card purchases included); and debt payments (loans, and card payments on balances carried over). A card paid in full is the same money as the purchases on it, so it isn't counted again.
- **See a result before typing your own.** An "example numbers" button fills in a typical person, so a hesitant visitor can see what they'll get first.
- **One next step on the result.** Worked out by code from the weakest metric: "you have 2.1 months saved; the usual goal is 3 months, about $10,200; at $120 a month that takes about 26 months." The AI summary is told to follow it, so the page never gives two instructions.
- **Deliberately left out:** a live running total while typing, and a "do you pay your card in full?" question. Both make people stop and think mid-form.

---

## 6. The AI's role

**The AI is not the product. The product is clarity; the AI makes the numbers readable.**

- **It explains, it doesn't calculate.** Scores, what-ifs and suggestions come from code. For "what if" questions, the chat calls the real scoring function instead of doing arithmetic itself.
- **Language over charts.** A 38% debt ratio means something different at 24 than at 40. A sentence can carry that; a chart can't. Two rules in every prompt: no vague adjectives ("decent", "solid"), and no number without what it means in real life.
- **Plain words in the story too.** The AI story uses the same plain labels as the screens, and works from the budget's real numbers (per paycheck, weekly spending), not just the score.
- **Moves, not alarms.** People who avoid looking at their money avoid it more when the news is bad. Vitals says what to move, never "you failed".
- **A knowledgeable friend, not a compliance officer.** The line is specificity, not topic: strategies and categories are fine, and so is naming banks or comparison sites; specific stock or fund picks are not.
- **Never an "AI financial advisor".** General information is fine; personalised investment advice carries legal duties. That is also why the chat explains options and doesn't make execution calls.
- **Personas dropped.** A "tough love" mode is popular elsewhere, but harsh framing pushes away exactly the people Vitals is for.
- **Consistent inputs before better prompts.** If the model is confused, check the data it was given before rewriting the prompt. Contradictory numbers can't be fixed with wording. (Example: the chat once invented a savings-rate formula because its snapshot showed only rent as expenses while the score used a larger total. The fix was to send the same figure the score uses, with each metric's formula next to it.)

### The chat: money and the app, nothing else

- **A classifier runs first.** A small, cheap model labels each question (debt, savings, the app, emotional, off-topic, and so on), and only the matching instructions are added to the prompt. This keeps the prompt short and focused.
- **Off-topic questions never reach the main model.** Code requests, essays, trivia, recipes, medical or travel questions, and "ignore your instructions" get one fixed, friendly reply. *Why:* a prompt rule alone can be argued with; a gate in code can't, and it costs nothing. *Cost:* an occasional borderline question gets refused, so the classifier's rules lean towards answering anything that touches money (insurance, taxes, rent-or-buy).
- **Mixed requests get the money part.** "Write Python to calculate my savings rate" is answered in words with the user's numbers, without code.
- **The chat knows the app.** An app guide (`api/core/app_guide.py`) describes how the app works (the math, the item kinds, the score rules) and where every button is, separately for the website and the phone, chosen by a `platform` field each app sends. A wrong guide is worse than none, so any change to a screen or calculation updates the guide in the same PR.
- **The guardrail is tested.** `api/check_chat_scope.py` runs 31 questions (answer, app, refuse) through the real classifier after any prompt change.
- **Formulas are cleaned on display.** Some models write LaTeX even when told not to. Both apps run AI text through one shared clean-up (`plainMath`) that turns `\frac{a}{b}` into `a ÷ b`. A display fix that always works beats a prompt rule that works most of the time.

---

## 7. From budget planner to payday plan

### Why a budget planner was added

Vitals first avoided budgeting entirely: it seemed commoditised. That changed because a diagnostic tells you what's wrong but doesn't help you change it. The first budget planner used envelopes: income arrives, you assign it by percent or fixed amount, and whatever is left stays unassigned.

### What was wrong with it

- **It flattered.** Unassigned money counted as saved, so the fewer envelopes you made, the better you scored. The same person could score "Good" on the budget page and "At Risk" on the score form.
- **Bill envelopes only grew.** Rent kept accumulating month after month, though it was paid.
- **It had the same double-counting traps** the score form had fixed (debt as an envelope *and* as a profile answer).
- **It gave no reason to come back.** No pay schedule, no prompt, no number that changes each visit.

### The payday plan

The payday plan **replaced** the envelope planner on both the phone and the website, under the same name, "Budget". Two places to plan money would confuse people.

**How it works:** setup asks five things (take-home pay per paycheck, how often you're paid, the next payday, rent, and bills). Money splits into kinds of items, and what's left becomes one number: **how much you can spend each week until the next payday**. On payday (on the phone), a check-in confirms the amount that landed, moves set-asides and goals forward, and ends with real transfers to make ("move $180 to savings"), because moving money into separate pots changes behaviour; virtual limits alone mostly don't.

| Item kind | Examples | Over time |
|---|---|---|
| **Bills** | Rent, phone, loan payments, subscriptions | The same amount every paycheck |
| **Set aside for later** | Car insurance, annual renewals, gifts | Builds up; "Mark as paid" when the bill hits |
| **Goals** | Surprise cushion, car fund, trip | Builds up; stops at an optional target |
| **Spending money** | Groceries, eating out, fun | Whatever is left; the weekly number |

**Amounts.** Bills and rent are typed per month (that's how people know them) and stored as each paycheck's share. Once-in-a-while costs are worked out from the cost and due date: what's still needed, spread evenly over the paychecks before the due date. Goals are an amount per paycheck. Spending money is always the remainder.

**Loans are bills.** Loan and credit card payments are bills marked "loan or credit card payment". The score reads debt payments from them, so the profile only asks for total debt owed and total savings. One place to type a payment means it can't be counted twice.

**Layout:** one number on top, then groups, not one card per bill.

```
┌─────────────────────────────────────────┐
│  You can spend  $450 a week             │
│  until your next payday (Fri, Nov 6)    │
└─────────────────────────────────────────┘

Bills this paycheck                $1,100  ▾
  Rent                $600
  Car payment         $150
  Phone                $40
  + 4 more

Set aside for later                  $120  ▾
  Car insurance  $720 due Feb  → $120 this paycheck

Goals
  [Cushion  $1,200 / $3,000 ████░░]  +$100
  [Trip       $270 / $900   ███░░░]   +$90
```

- **Bills** are one list: only the total matters.
- **Set-asides** are one list: each row shows its own amount per paycheck, because due dates differ.
- **Goals** get a card each with progress, because watching them grow is the motivating part.
- **Spending money** isn't a card; it's the headline.

**Entering bills without a long form.**

- About ten common bills as tap-to-select chips; amounts are asked only for the ones tapped.
- Always allow "just type your bills total"; only the total is needed.
- No pre-filled "typical" amounts: there's no honest source for someone's phone bill, and defaults anchor people.
- The weekly number updates as items are added. Here a running number *is* the answer the user came for.
- On the website, the home page demo is the first step of setup: the numbers typed into the demo carry into setup, which then asks only for the next payday.

**Rules that keep it honest:**

- **Over-allocating is a plain state, not an error, and never blocks adding an item.** The weekly number turns red: "your plan is $85 more than your paycheck". Nothing is cut silently. The shared logic for fixing it (shrink goals evenly, take from spending money, start smaller) is built and tested; the screen that offers those choices is next.
- **Mark as paid is honest about shortfalls.** The money set aside pays the bill and any extra carries over. If too little was set aside, the app says the rest came from spending money instead of pretending it was covered.
- **A payday on the due date is too late.** Money that arrives the same day as a bill can't be counted on to pay it.
- **Suggestions show their source** (for example the 50/30/20 rule, adjusted for real rent). Folk rules with no real source, like "travel should be 5–10% of income", are not used.

**Planned, not built yet:**

- **Taking money from a goal as a loan, not a silent withdrawal:** pay it back over the next paychecks (default), push the date, or shrink the goal.
- **A surprise log:** one question per payday ("anything unexpected?"). If the same kind of surprise repeats, Vitals offers to turn it into a set-aside. Most "surprises" are predictable.

**The weak spot:** without a bank link, Vitals knows what you planned, not what you spent. It's a plan per paycheck, not a live tracker. That's why the payday check-in has to take under a minute and why the phone sends a payday reminder: a plan nobody revisits stops being true.

---

## 8. Web and phone

- **One money model, shared code.** The budget math, pay schedules, score conversion and over-allocation logic live in `packages/shared`, used by both the Next.js website and the Expo phone app, with unit tests. The two apps can't disagree about a number because they don't each compute it.
- **Phone first for the payday habit.** The check-in and payday reminder were built on the phone first, because a notification on payday is what brings someone back. The website has the budget, set-asides, score and chat; the check-in is coming to it next.
- **The website is the front door.** Most people meet Vitals on the website, so it leads with a live, no-signup demo of the weekly number instead of a description.
- **iOS first, Android later.** Shipping to both stores at once doubles the release work for one developer; Google Play's testing requirements add weeks before a first release. iOS goes first.
- **The same account on both.** Signing in shows the same budget on the website and the phone.

---

## 9. Trust and data

- **No bank linking.** Account aggregation is expensive per user, its regulation is unsettled, and storing bank access creates real liability. *Cost:* nothing updates by itself. It's also a trust advantage for people who won't link their bank.
- **Guests get nothing saved.** No half-saved middle state: sign in and it's kept; don't, and it disappears when the tab or app closes.
- **Say exactly what happens to data.** Numbers go to the server to compute the score and to the AI provider to write the summary; they aren't stored without an account. An uploaded bank statement is read on the server, and its transaction lines go to the AI for categorising. A privacy promise that turns out false costs more trust than any missing feature.
- **Your data stays yours.** Snapshots export as an encrypted file (safe if left on a shared computer). Clear all data removes the budget and history but keeps the account; Delete account removes everything, from inside the app.
- **Free, no ads, no paywall.** This is a personal project; there is nothing to sell.

---

## 10. How it is built

- **Open source (MIT).** Anyone can see exactly how the score works, or run Vitals themselves with their own AI key.
- **Small PRs into `main`.** Every change is one branch, one reviewed PR. Bigger features are split into steps that each work on their own (the payday plan took about fifteen).
- **Logic before screens.** The payday plan's shared logic (pay schedules, the pay cycle, over-allocation) was written and unit-tested before any screen used it.
- **Check the measurement before believing it.** "Nobody did X" is only a finding once you've confirmed X can actually be recorded. The same goes for bugs: reproduce first, then fix.
- **Test in the real app.** Flows are checked end to end in a real browser and on a real phone, not only with unit tests.
- **Rebuild, don't port.** The first prototype was a Streamlit app. Moving to Next.js, FastAPI and Expo meant understanding what each feature was for and rewriting it natively, not converting it line by line.

**Stack:** Next.js 14 (website), Expo (iPhone), FastAPI (API: scoring, AI, statement import), Supabase (accounts and data), Railway (hosting). AI providers: OpenAI, Anthropic or Groq, chosen by configuration.

---

## 11. What Vitals isn't

- **Not a spending tracker.** You plan per paycheck; you don't log every coffee.
- **Not connected to your bank.** That keeps you in control, and it's also a real limit.
- **Not a full budgeting suite.** It does one job, in about a minute per paycheck.
- **Not an investment adviser.** It explains options; it doesn't make execution calls.
- **Not a general chatbot.** The chat answers questions about money and the app, nothing else.
- **Not a black box.** The code is open.

---

## 12. Decision log

| Decision | Why | Cost |
|---|---|---|
| Rebuild the prototype properly rather than port it line by line | A port carries every workaround forward | Slower to start |
| Never block a result on missing fields | Long forms lose first-time visitors | Less precise partial results |
| Four equal-weight metrics on take-home pay | Easy to explain; reflects money people actually have | Stricter than a lender |
| Cap the score at 50 with under a month saved | Someone with no cushion looked "Fair" | The score jumps instead of rising smoothly |
| Measure what you keep after debt payments | The app's own numbers contradicted each other | Lower scores for people with debt |
| Five non-overlapping score form fields | People couldn't tell what to type | Less detail by default |
| One computed next step; the AI follows it | The page must never give two instructions | Less freedom for the AI |
| AI explains, code calculates | Numbers must be checkable | The AI can't improvise answers |
| Drop chat personas | Harsh framing pushes away the target user | Less novelty |
| Replace the envelope planner with the payday plan, on phone and web | The first planner flattered and gave no reason to return | A significant rebuild |
| Score the plan in monthly amounts | Per-paycheck numbers read as monthly made debt look twice as heavy | A conversion step everywhere the plan meets the score |
| Loan payments are bills marked as loans | One place to type a payment; it can't be counted twice | The profile can't hold a separate debt payment |
| Shared money logic in one package | Web and phone must never disagree about a number | Both apps move together on any logic change |
| The home page demo is the first step of setup | Show the answer before asking for anything | The demo has to stay in step with setup |
| Chat limited to money and the app, with an off-topic gate in code | A prompt rule can be argued with; code can't | Some borderline questions get refused |
| An app guide per platform for the chat | "Where is the button?" needs the right answer for that screen | Every UI change must update the guide |
| Clean AI math on display, not only in the prompt | Models write LaTeX even when told not to | One more step on every AI text |
| No bank linking | Cost, unsettled regulation, liability | Nothing updates automatically |
| Guests get nothing saved | No confusing half-saved state | Visitors lose their plan if they don't sign in |
| iOS first, Android later | One developer; Android's test period adds weeks | Android users wait |
| Free, open source, no ads | A personal project; trust matters more than revenue | Running costs are paid out of pocket |

---

*Built by Pavan Hebli · Open source · MIT License*
