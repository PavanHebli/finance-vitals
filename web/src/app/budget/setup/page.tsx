"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addDays,
  addMonths,
  amountThisPaycheck,
  deviceTimezone,
  monthlyToPerPaycheck,
  paydayAfter,
  perPaycheckToWeekly,
  todayInTimezone,
  type BudgetCard,
  type PayFrequency,
} from "@vitals/shared";
import { Chip, MoneyField } from "@/components/plan/MoneyField";
import { analytics } from "@/lib/analytics";
import { CARD_COLORS, formatDay, money } from "@/lib/format";
import { useStore } from "@/lib/store";

// Payday plan setup, about a minute (same steps as the phone app):
// 1. take-home pay and how often  2. next payday  3. rent  4. bills
// 5. what that leaves to spend each week, then save.
// Bills are asked per month (how people know them) and stored as each
// paycheck's share.
// Coming from the home page demo, the demo's numbers arrive as URL
// parameters (pay, freq, rent, bills, save, insurance): they are filled in
// and setup starts at the payday question, so nothing is typed twice.

const FREQUENCY_VALUES: PayFrequency[] = ["biweekly", "semimonthly", "monthly"];
// The demo's example once-in-a-while cost.
const DEMO_INSURANCE = 600;

const FREQUENCIES: { value: PayFrequency; label: string; hint: string }[] = [
  { value: "biweekly", label: "Every 2 weeks", hint: "26 paychecks a year" },
  { value: "semimonthly", label: "Twice a month", hint: "The 15th and the last day" },
  { value: "monthly", label: "Once a month", hint: "12 paychecks a year" },
];

// One chip for every loan together (car, student, personal, credit cards).
// It becomes a bill marked as debt, which the score counts as debt payments.
const LOANS = "Loans and credit cards";
const COMMON_BILLS = ["Phone", "Internet", "Electricity", "Car insurance", "Subscriptions", "Gym", LOANS];

const LAST_STEP = 5;

// The next semi-monthly payday on or after today: the 15th or the last day
// of the month. Starting from yesterday means today counts if it's a payday.
function nextSemimonthlyPayday(today: string): string {
  return paydayAfter(addDays(today, -1), "semimonthly");
}

export default function PlanSetupPage() {
  const router = useRouter();
  const setPaySchedule = useStore((s) => s.setPaySchedule);
  const addPlanCard = useStore((s) => s.addPlanCard);
  const deleteBudgetCard = useStore((s) => s.deleteBudgetCard);
  // Setting up again replaces the plan; without this the bills were added a second time.
  const existingPlan = useStore((s) => s.paySchedule) !== null;

  const payTimezone = deviceTimezone();
  const today = todayInTimezone(payTimezone);

  const [step, setStep] = useState(1);
  const [pay, setPay] = useState(0);
  const [frequency, setFrequency] = useState<PayFrequency | null>(null);
  const [nextPayday, setNextPayday] = useState<string | null>(null);
  const [rent, setRent] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [billAmounts, setBillAmounts] = useState<Record<string, number>>({});
  const [useTotal, setUseTotal] = useState(false);
  const [billsTotal, setBillsTotal] = useState(0);
  const [loansTotal, setLoansTotal] = useState(0);
  // Only from the demo: savings per paycheck (becomes a goal) and the insurance example.
  const [goalPerPaycheck, setGoalPerPaycheck] = useState(0);
  const [withInsurance, setWithInsurance] = useState(false);
  const [fromDemo, setFromDemo] = useState(false);

  // Fill in the demo's numbers, once, when the page opens.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const demoPay = Number(params.get("pay"));
    const demoFreq = params.get("freq") as PayFrequency | null;
    if (!(demoPay > 0) || !demoFreq || !FREQUENCY_VALUES.includes(demoFreq)) return;
    setPay(demoPay);
    chooseFrequency(demoFreq);
    setRent(Number(params.get("rent")) || 0);
    setUseTotal(true);
    setBillsTotal(Number(params.get("bills")) || 0);
    setGoalPerPaycheck(Number(params.get("save")) || 0);
    setWithInsurance(params.get("insurance") === "1");
    setFromDemo(true);
    setStep(2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Everything per paycheck, from what was typed per month.
  const freq: PayFrequency = frequency ?? "biweekly";
  const rentPerPaycheck = monthlyToPerPaycheck(rent, freq);
  const billsMonthly = useTotal
    ? billsTotal + loansTotal
    : picked.reduce((sum, name) => sum + (billAmounts[name] ?? 0), 0);
  const billsPerPaycheck = monthlyToPerPaycheck(billsMonthly, freq);
  // The demo's insurance example: $600 due in 6 months, spread over the paychecks before it.
  const insuranceDue = addMonths(today, 6);
  const insuranceCard = {
    id: "demo-insurance", label: "Car insurance", type: "custom", kind: "occasional", allocationMode: "fixed",
    allocationValue: 0, balance: 0, paused: false, color: "", createdAt: "", goalAmount: DEMO_INSURANCE, dueDate: insuranceDue,
  } as BudgetCard;
  const insurancePerPaycheck =
    withInsurance && nextPayday ? amountThisPaycheck(insuranceCard, pay, nextPayday, freq) : 0;
  const spendingPerPaycheck = pay - rentPerPaycheck - billsPerPaycheck - goalPerPaycheck - insurancePerPaycheck;
  const spendingWeekly = perPaycheckToWeekly(spendingPerPaycheck, freq);

  // Dates to choose the next payday from. Semi-monthly needs no choice.
  const dayChoices: string[] = [];
  const daysToShow = frequency === "monthly" ? 31 : 14;
  for (let i = 0; i < daysToShow; i++) dayChoices.push(addDays(today, i));

  function chooseFrequency(value: PayFrequency) {
    setFrequency(value);
    setNextPayday(value === "semimonthly" ? nextSemimonthlyPayday(today) : null);
  }

  function toggleBill(name: string) {
    setPicked((current) => (current.includes(name) ? current.filter((n) => n !== name) : [...current, name]));
  }

  const canContinue =
    (step === 1 && pay > 0 && frequency !== null) ||
    (step === 2 && nextPayday !== null) ||
    step === 3 ||
    step === 4;

  function save() {
    if (!frequency || !nextPayday) return;
    if (existingPlan) {
      // Start over: remove the old bills, goals and once-in-a-while costs first.
      for (const card of useStore.getState().budgetCards) {
        if (card.type === "custom") deleteBudgetCard(card.id);
      }
    }
    setPaySchedule({ frequency, nextPayday, payTimezone, paycheckAmount: pay });

    let colorIndex = 0;
    const nextColor = () => CARD_COLORS[colorIndex++ % CARD_COLORS.length];

    if (rent > 0) {
      addPlanCard({ label: "Rent", kind: "bill", amountPerPaycheck: rentPerPaycheck, color: nextColor(), isHousing: true });
    }
    if (useTotal) {
      if (billsTotal > 0) {
        addPlanCard({ label: "Bills", kind: "bill", amountPerPaycheck: monthlyToPerPaycheck(billsTotal, frequency), color: nextColor() });
      }
      if (loansTotal > 0) {
        addPlanCard({ label: "Loan payments", kind: "bill", amountPerPaycheck: monthlyToPerPaycheck(loansTotal, frequency), color: nextColor(), isDebt: true });
      }
    } else {
      for (const name of picked) {
        const monthly = billAmounts[name] ?? 0;
        if (monthly <= 0) continue;
        addPlanCard({
          label: name === LOANS ? "Loan payments" : name,
          kind: "bill",
          amountPerPaycheck: monthlyToPerPaycheck(monthly, frequency),
          color: nextColor(),
          isDebt: name === LOANS,
        });
      }
    }
    if (goalPerPaycheck > 0) {
      addPlanCard({ label: "Savings", kind: "goal", amountPerPaycheck: goalPerPaycheck, color: nextColor() });
    }
    if (withInsurance) {
      addPlanCard({ label: "Car insurance", kind: "occasional", amountPerPaycheck: 0, color: nextColor(), goalAmount: DEMO_INSURANCE, dueDate: insuranceDue });
    }
    analytics.track("plan_setup_completed", { frequency, from_demo: fromDemo });
    router.push("/budget");
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={() => (step === 1 ? router.push("/budget") : setStep(step - 1))}
          className="text-[var(--brand)] font-semibold text-sm"
        >
          {step === 1 ? "Cancel" : "← Back"}
        </button>
        <span className="text-sm text-[var(--text-muted)]">
          Step {step} of {LAST_STEP}
        </span>
      </div>
      {existingPlan && (
        <div className="rounded-lg border border-[var(--warning)] px-4 py-3 mb-6 text-sm">
          You already have a budget. Finishing this setup <span className="font-semibold">replaces it</span>, including
          your goals and once-in-a-while costs.{" "}
          <button type="button" className="font-semibold text-[var(--brand)] underline" onClick={() => router.push("/budget")}>
            Go to my budget instead
          </button>
        </div>
      )}
      <div className="h-1.5 rounded-full bg-[var(--border)] mb-8 overflow-hidden">
        <div className="h-full bg-[var(--brand)] transition-all" style={{ width: `${(step / LAST_STEP) * 100}%` }} />
      </div>

      <div className="space-y-5">
        {step === 1 && (
          <>
            <h1 className="text-2xl font-bold">What lands in your account?</h1>
            <p className="text-[var(--text-muted)]">Your take-home pay for one paycheck, after tax.</p>
            <MoneyField label="Take-home pay per paycheck" value={pay} onChange={setPay} autoFocus />
            <div>
              <span className="label">How often are you paid?</span>
              <div className="space-y-2">
                {FREQUENCIES.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => chooseFrequency(f.value)}
                    className={`w-full text-left rounded-lg border px-4 py-3 ${
                      frequency === f.value
                        ? "border-[var(--brand)] bg-[color-mix(in_srgb,var(--brand)_10%,transparent)]"
                        : "border-[var(--border)] hover:bg-[var(--bg-2)]"
                    }`}
                  >
                    <span className={`block ${frequency === f.value ? "text-[var(--brand)] font-semibold" : ""}`}>{f.label}</span>
                    <span className="block text-xs text-[var(--text-muted)]">{f.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-2xl font-bold">When is your next payday?</h1>
            {fromDemo && (
              <p className="text-sm rounded-lg px-3 py-2 bg-[color-mix(in_srgb,var(--brand)_10%,transparent)]">
                Your numbers from the demo are filled in. Use Back to change them.
              </p>
            )}
            {frequency === "semimonthly" && nextPayday ? (
              <p className="text-[var(--text-muted)]">
                Paid on the 15th and the last day of the month, so your next payday is{" "}
                <span className="font-semibold text-[var(--text)]">{formatDay(nextPayday)}</span>.
              </p>
            ) : (
              <>
                <p className="text-[var(--text-muted)]">Pick the date. Your weekly number follows it.</p>
                <div className="flex flex-wrap gap-2">
                  {dayChoices.map((day) => (
                    <Chip key={day} selected={nextPayday === day} onClick={() => setNextPayday(day)}>
                      {day === today ? "Today" : formatDay(day)}
                    </Chip>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-2xl font-bold">Rent or mortgage</h1>
            <p className="text-[var(--text-muted)]">Per month. Leave it empty if you don&apos;t pay rent.</p>
            <MoneyField
              label="Rent per month"
              value={rent}
              onChange={setRent}
              autoFocus
              hint={rent > 0 ? `That's ${money(rentPerPaycheck)} from each paycheck.` : undefined}
            />
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="text-2xl font-bold">Which bills do you pay?</h1>
            <p className="text-[var(--text-muted)]">Pick the ones you have, then add what each costs a month. Rough is fine.</p>
            {useTotal ? (
              <>
                <MoneyField label="All your bills, per month" value={billsTotal} onChange={setBillsTotal} hint="Not counting loans. Those go below." />
                <MoneyField
                  label="Loan and credit card payments, per month"
                  value={loansTotal}
                  onChange={setLoansTotal}
                  hint="All of them together: car, student, personal, cards."
                />
              </>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {COMMON_BILLS.map((name) => (
                    <Chip key={name} selected={picked.includes(name)} onClick={() => toggleBill(name)}>
                      {name}
                    </Chip>
                  ))}
                </div>
                {picked.map((name) => (
                  <MoneyField
                    key={name}
                    label={`${name} per month`}
                    value={billAmounts[name] ?? 0}
                    onChange={(value) => setBillAmounts((current) => ({ ...current, [name]: value }))}
                    hint={name === LOANS ? "All of them together: car, student, personal, cards. You can list them one by one later." : undefined}
                  />
                ))}
              </>
            )}
            <button type="button" onClick={() => setUseTotal(!useTotal)} className="text-sm font-semibold text-[var(--brand)]">
              {useTotal ? "List my bills one by one instead" : "Just type my bills total instead"}
            </button>
          </>
        )}

        {step === 5 && (
          <>
            <p className="text-[var(--text-muted)]">After everything below, you can spend about</p>
            <p className={`text-5xl font-extrabold ${spendingWeekly < 0 ? "text-[var(--danger)]" : ""}`}>
              {spendingWeekly < 0 ? "−" : ""}
              {money(Math.abs(spendingWeekly))} <span className="text-2xl">a week</span>
            </p>
            {nextPayday && <p className="text-[var(--text-muted)]">Your next payday is {formatDay(nextPayday)}.</p>}
            <div className="card space-y-2 text-sm">
              <Row label="Each paycheck" value={money(pay)} />
              <Row label="Rent" value={`− ${money(rentPerPaycheck)}`} />
              <Row label="Bills" value={`− ${money(billsPerPaycheck)}`} />
              {goalPerPaycheck > 0 && <Row label="Savings (a goal)" value={`− ${money(goalPerPaycheck)}`} />}
              {insurancePerPaycheck > 0 && <Row label="Car insurance (set aside)" value={`− ${money(insurancePerPaycheck)}`} />}
              <Row label="Left to spend" value={money(spendingPerPaycheck)} bold />
            </div>
            {spendingWeekly < 0 && (
              <p className="text-sm text-[var(--text-muted)]">
                Your bills are more than your paycheck. Save the plan anyway, and you can look at what to change next.
              </p>
            )}
            <p className="text-sm text-[var(--text-muted)]">
              Next you can add savings goals and once-in-a-while costs. Nothing is linked to your bank.
            </p>
          </>
        )}
      </div>

      <div className="mt-8">
        {step < LAST_STEP ? (
          <button type="button" disabled={!canContinue} onClick={() => setStep(step + 1)} className="btn-primary w-full py-3 disabled:opacity-40">
            {step === 4 && !useTotal && picked.length === 0 ? "No bills, continue" : "Continue"}
          </button>
        ) : (
          <button type="button" onClick={save} className="btn-primary w-full py-3">
            Save my plan
          </button>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "font-bold" : "text-[var(--text-muted)]"}`}>
      <span>{label}</span>
      <span className="text-[var(--text)]">{value}</span>
    </div>
  );
}
