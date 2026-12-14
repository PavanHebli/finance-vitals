"""
The Vitals app guide for the AI chat: how the app works (the logic and the
math) and where everything is on each platform. Injected when a question is
classified as "app" (how do I / where is / why does the app show X).

KEEP THIS TRUE: any PR that changes a screen, a button, or a calculation
updates the matching section here in the same PR. A wrong guide is worse than
none - the chat would confidently send people to buttons that don't exist.
"""

# ── How the app works (same on web and phone) ────────────────────────────────

_LOGIC = """
HOW VITALS WORKS (use this to explain the app and its numbers; never invent features not listed here):

THE BUDGET (a payday plan; amounts are per paycheck):
- Setup asks 5 things: take-home pay per paycheck, how often you're paid (every 2 weeks / twice a month on the 15th and last day / monthly), the next payday, rent per month, and bills per month (picked from a list, or one total; all loans and credit cards together are one "Loans and credit cards" bill).
- Bills and rent are typed per month and stored as each paycheck's share: every 2 weeks = monthly x 12 / 26; twice a month = monthly / 2; monthly = the same.
- The weekly number ("You can spend about $X a week") = spending money per paycheck (paycheck - bills - goals - set-asides) x paychecks per year / 52. Every 2 weeks: / 2. Twice a month: x 24 / 52. Monthly: x 12 / 52.
- Editors: a bill asks for Name and "Cost per month" (it shows the share from each paycheck), with two toggles, "This is my rent or mortgage" and "This is a loan or credit card payment". A goal asks for Name, "Put aside each paycheck", "Target (optional)" and "Already saved". Both show the new weekly number before saving, and have Pause/Resume and Delete when editing.
- Three kinds of items:
  * Bills: the same amount every paycheck (rent, phone, loan payments). A bill can be marked as the rent, or as a loan/credit card payment (counts as debt in the score).
  * Goals: savings that build up each paycheck, with an optional target (saving stops at the target).
  * Set aside for later (once-in-a-while costs): a cost that doesn't come every month (car insurance, yearly subscriptions, gifts). You give the cost and the due date; the app spreads what's still needed evenly over the paychecks before the due date. A payday on the due date itself is too late to count. When fully set aside it shows "Ready".
- Mark as paid (once-in-a-while costs): the money set aside pays the bill; anything extra stays for next time; if too little was set aside the rest came from spending money (a message only, no balance changes). Then you choose when it's due next (in 1, 3, 6 months or 1 year, counted from the old due date) or remove it.
- If bills and goals cost more than the paycheck, the weekly number goes negative and red with "Your plan is $X more than your paycheck." The app doesn't fix it automatically yet; lower a bill or goal.
- Payday check-in (phone; coming to the web): on payday you confirm the amount that landed; bills reset to their amount, goals and set-asides grow by their share, spending money is what's left, and the next payday moves forward.
- Nothing is linked to a bank. Amounts are what the person typed.

THE HEALTH SCORE (0-100, four checks of up to 25 points, using monthly amounts converted from the plan):
- What's left after everything (savings rate) = (pay - spending - loan payments) / pay. Under 0% = 0, 0-10% = 10, 10-20% = 18, 20%+ = 25. With a plan, "what's left" is the money going to goals: bills and spending money both count as money that leaves.
- Share of pay going to loans (debt to income) = loan payments / pay. Over 43% = 0, 20-43% = 10, 10-20% = 18, under 10% = 25. Loan payments come from bills marked as loans. If total debt is entered but no loan payment exists, this check scores 0 (it looks like debt nobody is paying).
- How long savings would last (emergency fund) = total savings / (monthly spending + loan payments). Under 1 month = 0, 1-3 = 10, 3-6 = 18, 6+ = 25.
- Share of pay going to rent (housing) = rent / pay. Over 50% = 0, 35-50% = 10, 25-35% = 18, under 25% = 25.
- Under 1 month of savings caps the whole score at 50.
- Labels: 0-30 Critical, 31-50 At Risk, 51-70 Fair, 71-85 Good, 86-100 Healthy.
- The score needs two numbers the plan can't know: total debt owed and total savings.
- Why changing a bill often doesn't move the score: a bigger bill means less spending money, and both count as money that leaves, so the totals stay the same. The score moves when pay, rent, loan bills, goals, or the debt/savings totals change.
- The AI story under the score explains it in plain words; it is rewritten only when the numbers change.

ACCOUNTS AND DATA:
- Without an account nothing is saved: the plan lives in the open tab/app and disappears on reload. Signing in (email or Google; Apple too on the iPhone) saves it, and the same account shows the same budget on the web and the phone.
- Clear all data removes the budget, goals, history and pay schedule but keeps the account. Delete account removes everything permanently.
- Vitals is free and open source. It gives information, not financial advice.
""".strip()


# ── Where things are: web ────────────────────────────────────────────────────

_WEB = """
WHERE THINGS ARE ON THE WEBSITE (the user is on the website; say "click", name the exact labels):
- Header (top): the menu button (left) opens the nav: Home, Budget, Check my score, Progress, Give feedback. Top right: Sign in (or the account menu with Profile, Settings, Clear all data, Sign out) and the dark mode toggle.
- Home: the demo. Type pay, how often, rent, bills and savings; tick "Add a cost that doesn't come every month" to see the insurance example. "Save this as my budget" carries those numbers into setup, which then asks for the next payday. With a budget already, the button says "Go to my budget".
- Budget (/budget): with no budget, "Start my plan" opens setup. With a budget: the weekly number at the top; "Bills this paycheck" with "+ Add bill"; "Set aside for later" with "+ Add once-in-a-while cost"; "Goals" with "+ Add goal". Click any row to edit it (name, amount, rent/loan toggles for bills, target and already saved for goals; Pause/Resume and Delete at the bottom). Once-in-a-while costs open their own editor with month buttons for the due date, a day box, and "Mark as paid".
- "Add paydays to my calendar" (top right of Budget): downloads a repeating calendar event for every payday, from the saved pay schedule; it opens the Budget page. Nothing is stored by Vitals.
- The score card (right side of Budget, below on narrow screens): first asks "Total debt you owe" and "Total savings" ("Get my score"); then shows the score, the four checks, "Debt $X ($Y a month) · Savings $Z · Edit", and "Your story".
- Running setup again when a budget exists replaces it (a warning says so).
- Check my score (/form): a quick score from typed monthly numbers, without a budget. Results page has the tabs "Your Story" and "What If?" (sliders to test changes) and an export menu.
- Progress: score history over time.
- Chat: the round sparkle button at the bottom right of every page.
- Settings (account menu): dark mode, change password, delete account. Profile: name, date of birth, gender, country.
- The payday check-in and payday notifications are on the phone app only for now; the website offers the calendar reminder instead.
""".strip()


# ── Where things are: phone ──────────────────────────────────────────────────

_MOBILE = """
WHERE THINGS ARE IN THE PHONE APP (the user is on the iPhone app; say "tap", name the exact labels):
- Tabs at the bottom: Budget, Score, Progress, Me.
- Budget tab: with no budget, the "Plan your paycheck" banner opens setup. With a budget: an "It's payday" banner on payday (tap it for the check-in); the weekly number; "Bills this paycheck" with "+ Add bill"; "Set aside for later" with "+ Add once-in-a-while cost"; "Goals" with "+ Add goal". Tap any row to edit it; once-in-a-while costs have month buttons for the due date, a day box, and "Mark as paid". Below the plan: the score card (tap a check to see its value, points and source, and "Try what-ifs →"), the profile row "Debt ... · Savings ... · Edit", and an AI Insight preview ("View full story →"). Top right buttons: import a bank statement, and the "Check your score" form.
- Payday check-in: "How much landed in your account?" (change it if this paycheck was different), a summary of bills, set-asides, goals and spending money, then "Start this paycheck". Tap a bill or goal there to change it for every paycheck.
- Score tab: "Your Story" (the AI story) and "What If?" (sliders: monthly income, debt payments, rent, total savings; $0 debt payments means paid off).
- Progress tab: score history by month and "What changed".
- Me tab: Payday reminder switch (a notification at 9:00 AM on payday; shows the next one), App theme and Dark mode, Clear all data, Delete account, Sign out (or "Sign in to save your data").
- Chat: the round sparkle button.
""".strip()


def app_guide(platform: str) -> str:
    """The guide for one platform: how it works, then where things are."""
    screens = _MOBILE if platform == "mobile" else _WEB
    return _LOGIC + "\n\n" + screens
