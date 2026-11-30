"use client";

import type { ReactNode } from "react";
import {
  amountThisPaycheck,
  cardKind,
  daysBetween,
  nextPaydayFrom,
  perPaycheckToWeekly,
  planPaycheck,
  todayInTimezone,
  type BudgetCard,
  type PaySchedule,
} from "@vitals/shared";
import { formatDay, money } from "@/lib/format";
import { useStore } from "@/lib/store";

// The payday plan (same layout as the phone app): one number on top, then
// Bills (one list), Set aside for later (one list) and Goals (a card each).
// Amounts are per paycheck.

export function PlanView({
  schedule,
  onEditCard,
  onAddCard,
}: {
  schedule: PaySchedule;
  onEditCard: (card: BudgetCard) => void;
  onAddCard: (kind: "bill" | "goal" | "occasional") => void;
}) {
  const cards = useStore((s) => s.budgetCards);

  const paycheck = schedule.paycheckAmount ?? 0;
  const today = todayInTimezone(schedule.payTimezone);
  // If the saved payday has passed, show the next real one.
  const nextPayday = nextPaydayFrom(schedule, today);
  const plan = planPaycheck(cards, paycheck, nextPayday, schedule.frequency);
  const weekly = perPaycheckToWeekly(plan.spendingMoney, schedule.frequency);
  const daysLeft = daysBetween(today, nextPayday);

  const custom = cards.filter((c) => c.type === "custom");
  const bills = custom.filter((c) => cardKind(c) === "bill");
  const setAsides = custom.filter((c) => cardKind(c) === "occasional");
  const goals = custom.filter((c) => cardKind(c) === "goal");

  const amount = (card: BudgetCard) => amountThisPaycheck(card, paycheck, nextPayday, schedule.frequency);
  const total = (list: BudgetCard[]) => list.reduce((sum, c) => sum + amount(c), 0);

  return (
    <div className="space-y-4">
      <div className="card">
        <p className="text-sm text-[var(--text-muted)]">You can spend about</p>
        <p className={`text-5xl font-extrabold my-1 ${weekly < 0 ? "text-[var(--danger)]" : ""}`}>
          {weekly < 0 ? "−" : ""}
          {money(Math.abs(weekly))} <span className="text-2xl font-bold">a week</span>
        </p>
        <p className="text-sm text-[var(--text-muted)]">
          until your next payday ({formatDay(nextPayday)}
          {daysLeft > 0 ? `, ${daysLeft} ${daysLeft === 1 ? "day" : "days"} away` : ""}) · {money(paycheck)} a paycheck
        </p>
        {plan.spendingMoney < 0 && (
          <p className="text-sm text-[var(--danger)] mt-2">Your plan is {money(-plan.spendingMoney)} more than your paycheck.</p>
        )}
      </div>

      <Section title="Bills this paycheck" total={total(bills)}>
        {bills.length === 0 && <p className="text-sm text-[var(--text-muted)]">No bills yet.</p>}
        {bills.map((card) => (
          <Row key={card.id} card={card} value={money(amount(card))} onClick={() => onEditCard(card)} />
        ))}
        <AddButton label="+ Add bill" onClick={() => onAddCard("bill")} />
      </Section>

      <Section title="Set aside for later" total={total(setAsides)}>
        {setAsides.length === 0 && (
          <p className="text-sm text-[var(--text-muted)]">
            Costs that don&apos;t come every month, like car insurance, a yearly subscription or gifts.
          </p>
        )}
        {setAsides.map((card) => (
          <Row
            key={card.id}
            card={card}
            detail={setAsideDetail(card, today)}
            value={card.balance >= (card.goalAmount ?? 0) ? "Ready ✓" : `${money(amount(card))} this paycheck`}
            onClick={() => onEditCard(card)}
          />
        ))}
        <AddButton label="+ Add once-in-a-while cost" onClick={() => onAddCard("occasional")} />
      </Section>

      <div className="flex items-center justify-between pt-2">
        <h2 className="font-bold">Goals</h2>
        <AddButton label="+ Add goal" onClick={() => onAddCard("goal")} />
      </div>
      {goals.length === 0 && <p className="text-sm text-[var(--text-muted)]">No goals yet. A small cushion is a good first one.</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        {goals.map((card) => (
          <GoalCard key={card.id} card={card} perPaycheck={amount(card)} onClick={() => onEditCard(card)} />
        ))}
      </div>
    </div>
  );
}

// "$200 of $600 · due Mar 1", with "due now" once the date has come.
function setAsideDetail(card: BudgetCard, today: string): string {
  const saved = `${money(card.balance)} of ${money(card.goalAmount ?? 0)}`;
  if (!card.dueDate) return `${saved} · no due date`;
  if (card.dueDate <= today) return `${saved} · due now: click to mark as paid`;
  return `${saved} · due ${formatDay(card.dueDate)}`;
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="text-sm font-semibold text-[var(--brand)] hover:underline">
      {label}
    </button>
  );
}

function Section({ title, total, children }: { title: string; total: number; children: ReactNode }) {
  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">{title}</h2>
        <span className="font-bold">{money(total)}</span>
      </div>
      {children}
    </div>
  );
}

function Row({ card, value, detail, onClick }: { card: BudgetCard; value: string; detail?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-[calc(100%+1rem)] -mx-2 px-2 py-1.5 flex items-center gap-3 text-left rounded-lg hover:bg-[var(--bg)] ${card.paused ? "opacity-50" : ""}`}
    >
      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: card.color }} />
      <span className="flex-1 min-w-0">
        <span className="block">
          {card.label}
          {card.paused ? " (paused)" : ""}
          {card.isHousing ? <span className="text-xs text-[var(--text-muted)]"> · rent</span> : null}
          {card.isDebt ? <span className="text-xs text-[var(--text-muted)]"> · loan</span> : null}
        </span>
        {detail && <span className="block text-xs text-[var(--text-muted)]">{detail}</span>}
      </span>
      <span className="shrink-0">{value}</span>
    </button>
  );
}

function GoalCard({ card, perPaycheck, onClick }: { card: BudgetCard; perPaycheck: number; onClick: () => void }) {
  const target = card.goalAmount ?? 0;
  const progress = target > 0 ? Math.min(1, card.balance / target) : 0;
  return (
    <button type="button" onClick={onClick} className={`card text-left space-y-2 hover:border-[var(--brand)] ${card.paused ? "opacity-50" : ""}`}>
      <div className="flex items-center justify-between">
        <span className="font-bold">
          {card.label}
          {card.paused ? " (paused)" : ""}
        </span>
        <span className="text-sm font-bold text-[var(--brand)]">+{money(perPaycheck)}</span>
      </div>
      <p className="text-sm text-[var(--text-muted)]">
        {target > 0 ? `${money(card.balance)} of ${money(target)}` : `${money(card.balance)} saved`}
      </p>
      {target > 0 && (
        <div className="h-2 rounded-full bg-[var(--border)] overflow-hidden">
          <div className="h-full rounded-full" style={{ background: card.color, width: `${progress * 100}%` }} />
        </div>
      )}
    </button>
  );
}
