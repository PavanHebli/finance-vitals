"use client";

import { useState } from "react";
import {
  amountThisPaycheck,
  cardKind,
  monthlyToPerPaycheck,
  nextPaydayFrom,
  perPaycheckToMonthly,
  perPaycheckToWeekly,
  planPaycheck,
  todayInTimezone,
  type BudgetCard,
} from "@vitals/shared";
import { MoneyField, Modal } from "@/components/plan/MoneyField";
import { CARD_COLORS, money } from "@/lib/format";
import { useStore } from "@/lib/store";

// Add or edit a bill or a goal on the payday plan (same rules as the phone app).
// - Bills are typed per month (how people know them) and stored as each
//   paycheck's share. One bill can be the rent; any bill can be marked as a
//   loan or credit card payment (the score counts those as debt).
// - Goals are typed per paycheck, with an optional target and what's already saved.
// A preview shows what the weekly spending number becomes before saving.
// The parent mounts this only while it is open, so the form starts fresh each time.

export function PlanCardModal({
  card,
  newKind,
  onClose,
}: {
  card: BudgetCard | null; // null = a new one
  newKind: "bill" | "goal";
  onClose: () => void;
}) {
  const cards = useStore((s) => s.budgetCards);
  const schedule = useStore((s) => s.paySchedule);
  const addPlanCard = useStore((s) => s.addPlanCard);
  const updateBudgetCard = useStore((s) => s.updateBudgetCard);
  const setBudgetCardBalance = useStore((s) => s.setBudgetCardBalance);
  const toggleBudgetPause = useStore((s) => s.toggleBudgetPause);
  const deleteBudgetCard = useStore((s) => s.deleteBudgetCard);

  const kind = card ? cardKind(card) : newKind;
  const frequency = schedule?.frequency ?? "biweekly";
  const paycheck = schedule?.paycheckAmount ?? 0;
  const nextPayday = schedule ? nextPaydayFrom(schedule, todayInTimezone(schedule.payTimezone)) : "";
  const current = card ? amountThisPaycheck(card, paycheck, nextPayday, frequency) : 0;

  const [name, setName] = useState(card?.label ?? "");
  const [monthly, setMonthly] = useState(card ? Math.round(perPaycheckToMonthly(current, frequency)) : 0); // bills
  const [perPaycheck, setPerPaycheck] = useState(current); // goals
  const [isRent, setIsRent] = useState(card?.isHousing ?? false);
  const [isDebt, setIsDebt] = useState(card?.isDebt ?? false);
  const [target, setTarget] = useState(card?.goalAmount ?? 0);
  const [saved, setSaved] = useState(card?.balance ?? 0);

  const amountPerPaycheck = kind === "bill" ? monthlyToPerPaycheck(monthly, frequency) : perPaycheck;

  // What the weekly number would be with this change.
  const draft = {
    ...(card ?? {
      id: "draft", type: "custom", color: "", createdAt: "", paused: false,
      purpose: kind === "goal" ? "saving" : "expense", kind,
    }),
    label: name,
    allocationMode: "fixed",
    allocationValue: amountPerPaycheck,
    balance: kind === "goal" ? saved : card?.balance ?? 0,
    goalAmount: kind === "goal" && target > 0 ? target : undefined,
  } as BudgetCard;
  const draftCards = card ? cards.map((c) => (c.id === card.id ? draft : c)) : [...cards, draft];
  const weeklyAfter = perPaycheckToWeekly(planPaycheck(draftCards, paycheck, nextPayday, frequency).spendingMoney, frequency);

  const canSave = name.trim() !== "" && amountPerPaycheck > 0;

  function save() {
    if (!canSave) return;
    const label = name.trim();

    // Only one bill can be the rent: unmark any other.
    if (kind === "bill" && isRent) {
      for (const other of cards) {
        if (other.isHousing && other.id !== card?.id) updateBudgetCard(other.id, { isHousing: false });
      }
    }

    if (card) {
      updateBudgetCard(card.id, {
        label,
        allocationMode: "fixed",
        allocationValue: amountPerPaycheck,
        // A target of 0 means "no target" (and clears an old one).
        ...(kind === "bill" ? { isHousing: isRent, isDebt } : { goalAmount: target }),
      });
      if (kind === "goal" && saved !== card.balance) setBudgetCardBalance(card.id, saved);
    } else {
      const customCount = cards.filter((c) => c.type === "custom").length;
      addPlanCard({
        label,
        kind,
        amountPerPaycheck,
        color: CARD_COLORS[customCount % CARD_COLORS.length],
        isHousing: kind === "bill" ? isRent : false,
        isDebt: kind === "bill" ? isDebt : false,
        goalAmount: kind === "goal" && target > 0 ? target : undefined,
        balance: kind === "goal" ? saved : 0,
      });
    }
    onClose();
  }

  function remove() {
    if (!card) return;
    if (window.confirm(`Delete "${card.label}"? It will be removed from your plan.`)) {
      deleteBudgetCard(card.id);
      onClose();
    }
  }

  const title = card ? `Edit ${kind === "goal" ? "goal" : "bill"}` : kind === "goal" ? "Add a goal" : "Add a bill";
  const toggle = (on: boolean) =>
    `w-full text-left rounded-lg border px-4 py-3 text-sm font-medium ${
      on ? "border-[var(--brand)] text-[var(--brand)] bg-[color-mix(in_srgb,var(--brand)_10%,transparent)]" : "border-[var(--border)]"
    }`;

  return (
    <Modal title={title} onClose={onClose}>
      <label className="block">
        <span className="label">Name</span>
        <input
          className="input"
          value={name}
          autoFocus
          onChange={(e) => setName(e.target.value)}
          placeholder={kind === "goal" ? "e.g. Cushion, Trip" : "e.g. Phone, Car payment"}
        />
      </label>

      {kind === "bill" ? (
        <>
          <MoneyField
            label="Cost per month"
            value={monthly}
            onChange={setMonthly}
            hint={monthly > 0 ? `${money(amountPerPaycheck)} from each paycheck` : undefined}
          />
          <button type="button" className={toggle(isRent)} onClick={() => { setIsRent(!isRent); setIsDebt(false); }}>
            {isRent ? "✓ " : ""}This is my rent or mortgage
          </button>
          <button type="button" className={toggle(isDebt)} onClick={() => { setIsDebt(!isDebt); setIsRent(false); }}>
            {isDebt ? "✓ " : ""}This is a loan or credit card payment
          </button>
        </>
      ) : (
        <>
          <MoneyField label="Put aside each paycheck" value={perPaycheck} onChange={setPerPaycheck} />
          <MoneyField label="Target (optional)" value={target} onChange={setTarget} hint="Saving stops once you reach it." />
          <MoneyField label="Already saved" value={saved} onChange={setSaved} />
        </>
      )}

      {amountPerPaycheck > 0 && (
        <p className={`text-sm ${weeklyAfter < 0 ? "text-[var(--danger)]" : "text-[var(--text-muted)]"}`}>
          With this, you can spend about {weeklyAfter < 0 ? "−" : ""}
          {money(Math.abs(weeklyAfter))} a week.
        </p>
      )}

      <button type="button" disabled={!canSave} onClick={save} className="btn-primary w-full py-3 disabled:opacity-40">
        {card ? "Save" : kind === "goal" ? "Add goal" : "Add bill"}
      </button>

      {card && (
        <div className="flex justify-between text-sm font-semibold">
          <button type="button" className="text-[var(--brand)]" onClick={() => { toggleBudgetPause(card.id); onClose(); }}>
            {card.paused ? "Resume" : "Pause"}
          </button>
          <button type="button" className="text-[var(--danger)]" onClick={remove}>
            Delete
          </button>
        </div>
      )}
    </Modal>
  );
}
