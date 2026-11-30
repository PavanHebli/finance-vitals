"use client";

import { useState } from "react";
import {
  addMonths,
  amountThisPaycheck,
  dateFromParts,
  nextPaydayFrom,
  paychecksBefore,
  perPaycheckToWeekly,
  planPaycheck,
  todayInTimezone,
  type BudgetCard,
} from "@vitals/shared";
import { Chip, MoneyField, Modal } from "@/components/plan/MoneyField";
import { CARD_COLORS, formatDay, money } from "@/lib/format";
import { useStore } from "@/lib/store";

// Add or edit a cost that comes once in a while (same rules as the phone app):
// car insurance every 6 months, a yearly subscription, holiday gifts. You give
// the cost and the due date; the plan puts aside an even share from each
// paycheck before then. "Mark as paid" uses what was set aside and asks when
// it is due next. The parent mounts this only while it is open.

const NEXT_CHOICES = [
  { label: "In 1 month", months: 1 },
  { label: "In 3 months", months: 3 },
  { label: "In 6 months", months: 6 },
  { label: "In 1 year", months: 12 },
];

// The next 12 months, starting with this one: { year, month (1-12), label }.
function monthChoices(today: string) {
  const [year, month] = today.split("-").map(Number);
  const choices = [];
  for (let i = 0; i < 12; i++) {
    const first = addMonths(`${year}-${String(month).padStart(2, "0")}-01`, i);
    const [y, m] = first.split("-").map(Number);
    const name = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
    choices.push({ year: y, month: m, label: y === year ? name : `${name} ${y}` });
  }
  return choices;
}

export function OccasionalModal({ card, onClose }: { card: BudgetCard | null; onClose: () => void }) {
  const cards = useStore((s) => s.budgetCards);
  const schedule = useStore((s) => s.paySchedule);
  const addPlanCard = useStore((s) => s.addPlanCard);
  const updateBudgetCard = useStore((s) => s.updateBudgetCard);
  const setBudgetCardBalance = useStore((s) => s.setBudgetCardBalance);
  const markPaidInStore = useStore((s) => s.markPaid);
  const toggleBudgetPause = useStore((s) => s.toggleBudgetPause);
  const deleteBudgetCard = useStore((s) => s.deleteBudgetCard);

  const frequency = schedule?.frequency ?? "biweekly";
  const paycheck = schedule?.paycheckAmount ?? 0;
  const today = schedule ? todayInTimezone(schedule.payTimezone) : "";
  const nextPayday = schedule ? nextPaydayFrom(schedule, today) : "";
  const months = today ? monthChoices(today) : [];

  const [initialYear, initialMonth, initialDay] = card?.dueDate ? card.dueDate.split("-").map(Number) : [0, 0, 1];
  const [name, setName] = useState(card?.label ?? "");
  const [cost, setCost] = useState(card?.goalAmount ?? 0);
  const [dueYear, setDueYear] = useState(initialYear);
  const [dueMonth, setDueMonth] = useState(initialMonth); // 1-12, 0 = not picked yet
  const [dueDay, setDueDay] = useState(initialDay);
  const [setAside, setSetAside] = useState(card?.balance ?? 0);
  const [paying, setPaying] = useState(false); // showing the "Mark as paid" choices

  const dueDate = dueMonth > 0 ? dateFromParts(dueYear, dueMonth, dueDay) : "";
  const dateOk = dueDate !== "" && dueDate >= today;

  // The card as it would be saved, to preview the per-paycheck share and the weekly number.
  const draft = {
    ...(card ?? { id: "draft", type: "custom", color: "", createdAt: "", paused: false, purpose: "expense", kind: "occasional" }),
    label: name,
    allocationMode: "fixed",
    allocationValue: 0,
    goalAmount: cost,
    balance: setAside,
    dueDate: dueDate || undefined,
  } as BudgetCard;
  const perPaycheck = dateOk ? amountThisPaycheck(draft, paycheck, nextPayday, frequency) : 0;
  const paychecksLeft = dateOk ? paychecksBefore(nextPayday, frequency, dueDate) : 0;
  const draftCards = card ? cards.map((c) => (c.id === card.id ? draft : c)) : [...cards, draft];
  const weeklyAfter = perPaycheckToWeekly(planPaycheck(draftCards, paycheck, nextPayday, frequency).spendingMoney, frequency);

  const canSave = name.trim() !== "" && cost > 0 && dateOk;

  let preview = "";
  if (canSave) {
    if (setAside >= cost) preview = "Already covered: nothing more to put aside.";
    else if (paychecksLeft <= 0) preview = `Due before your next payday: the ${money(cost - setAside)} still needed comes from the next paycheck.`;
    else preview = `${money(perPaycheck)} from each paycheck, ${paychecksLeft} ${paychecksLeft === 1 ? "paycheck" : "paychecks"} before ${formatDay(dueDate)}.`;
  }

  function save() {
    if (!canSave) return;
    const label = name.trim();
    if (card) {
      updateBudgetCard(card.id, { label, goalAmount: cost, dueDate });
      if (setAside !== card.balance) setBudgetCardBalance(card.id, setAside);
    } else {
      const customCount = cards.filter((c) => c.type === "custom").length;
      addPlanCard({
        label,
        kind: "occasional",
        amountPerPaycheck: 0, // worked out from the cost and due date instead
        color: CARD_COLORS[customCount % CARD_COLORS.length],
        goalAmount: cost,
        dueDate,
        balance: setAside,
      });
    }
    onClose();
  }

  function markPaid(monthsLater: number) {
    if (!card) return;
    markPaidInStore(card.id, addMonths(card.dueDate ?? today, monthsLater));
    onClose();
  }

  function remove(message: string) {
    if (!card) return;
    if (window.confirm(`Delete "${card.label}"? ${message}`)) {
      deleteBudgetCard(card.id);
      onClose();
    }
  }

  // "Mark as paid": what happens to the money, then when it is due next.
  if (card && paying) {
    const cardCost = card.goalAmount ?? 0;
    const short = cardCost - card.balance;
    return (
      <Modal title={`Paid ${card.label}`} onClose={onClose}>
        <p className="text-sm leading-relaxed">
          {short > 0
            ? `You had ${money(card.balance)} set aside for the ${money(cardCost)} bill. The other ${money(short)} came from your spending money.`
            : `The ${money(cardCost)} you set aside paid it.${short < 0 ? ` The extra ${money(-short)} stays for next time.` : ""}`}
        </p>
        <div>
          <span className="label">When is it due next?</span>
          <div className="flex flex-wrap gap-2">
            {NEXT_CHOICES.map((c) => (
              <Chip key={c.months} selected={false} onClick={() => markPaid(c.months)}>
                {c.label}
              </Chip>
            ))}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-2">
            Counted from {card.dueDate ? formatDay(card.dueDate) : "today"}. You can change the date afterwards.
          </p>
        </div>
        <div className="flex justify-between text-sm font-semibold">
          <button type="button" className="text-[var(--brand)]" onClick={() => setPaying(false)}>
            Back
          </button>
          <button type="button" className="text-[var(--danger)]" onClick={() => remove("It won't come again, so it is removed from your plan.")}>
            Not again: remove it
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={card ? "Edit once-in-a-while cost" : "Add a once-in-a-while cost"} onClose={onClose}>
      <label className="block">
        <span className="label">Name</span>
        <input
          className="input"
          value={name}
          autoFocus
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Car insurance, Gifts, Amazon Prime"
        />
      </label>

      <MoneyField label="What it costs" value={cost} onChange={setCost} />

      <div>
        <span className="label">When is it due?</span>
        <div className="flex flex-wrap gap-2">
          {months.map((m) => (
            <Chip
              key={`${m.year}-${m.month}`}
              selected={m.year === dueYear && m.month === dueMonth}
              onClick={() => { setDueYear(m.year); setDueMonth(m.month); }}
            >
              {m.label}
            </Chip>
          ))}
        </div>
      </div>
      {dueMonth > 0 && (
        <MoneyField
          label="Day of the month"
          prefix=""
          value={dueDay}
          onChange={setDueDay}
          hint={dateOk ? `Due ${formatDay(dueDate)}` : "That day has already passed. Pick a later one."}
        />
      )}

      <MoneyField label="Already set aside" value={setAside} onChange={setSetAside} />

      {preview && <p className="text-sm">{preview}</p>}
      {canSave && (
        <p className={`text-sm ${weeklyAfter < 0 ? "text-[var(--danger)]" : "text-[var(--text-muted)]"}`}>
          With this, you can spend about {weeklyAfter < 0 ? "−" : ""}
          {money(Math.abs(weeklyAfter))} a week.
        </p>
      )}

      <button type="button" disabled={!canSave} onClick={save} className="btn-primary w-full py-3 disabled:opacity-40">
        {card ? "Save" : "Add"}
      </button>

      {card && (
        <>
          <button type="button" onClick={() => setPaying(true)} className="btn-secondary w-full py-2.5 font-semibold text-[var(--brand)]">
            Mark as paid
          </button>
          <div className="flex justify-between text-sm font-semibold">
            <button type="button" className="text-[var(--brand)]" onClick={() => { toggleBudgetPause(card.id); onClose(); }}>
              {card.paused ? "Resume" : "Pause"}
            </button>
            <button type="button" className="text-[var(--danger)]" onClick={() => remove("It will be removed from your plan.")}>
              Delete
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
