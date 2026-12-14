"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cardKind, type BudgetCard } from "@vitals/shared";
import { OccasionalModal } from "@/components/plan/OccasionalModal";
import { PlanCardModal } from "@/components/plan/PlanCardModal";
import { PlanScore } from "@/components/plan/PlanScore";
import { PlanView } from "@/components/plan/PlanView";
import { PaydayReminder } from "@/components/PaydayReminder";
import { useStore } from "@/lib/store";

// Budget: the payday plan on the web, the same plan as the phone app's Budget tab.
// No plan yet: a short pitch and the setup button. With a plan: the plan on
// the left, its health score and AI story on the right.

type Editing =
  | { type: "plan"; card: BudgetCard | null; kind: "bill" | "goal" }
  | { type: "occasional"; card: BudgetCard | null }
  | null;

export default function BudgetPage() {
  const schedule = useStore((s) => s.paySchedule);
  const authChecked = useStore((s) => s.authChecked);
  const userId = useStore((s) => s.userId);
  const [editing, setEditing] = useState<Editing>(null);

  function editCard(card: BudgetCard) {
    if (cardKind(card) === "occasional") setEditing({ type: "occasional", card });
    else setEditing({ type: "plan", card, kind: "bill" });
  }

  function addCard(kind: "bill" | "goal" | "occasional") {
    if (kind === "occasional") setEditing({ type: "occasional", card: null });
    else setEditing({ type: "plan", card: null, kind });
  }

  // Wait until a signed-in user's plan has loaded, so it doesn't flash "no plan".
  if (!authChecked) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-[var(--text-muted)]">Loading your budget…</div>;
  }

  if (!schedule) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
        <h1 className="text-3xl font-bold">Plan your paycheck</h1>
        <p className="text-[var(--text-muted)] leading-relaxed">
          Tell it your pay, rent and bills, about a minute. You get one number: what you can spend each week until
          payday, with bills, goals and once-in-a-while costs already covered.
        </p>
        <Link href="/budget/setup" className="btn-primary text-base px-8 py-3 inline-flex items-center gap-2">
          Start my plan <ArrowRight size={16} />
        </Link>
        {!userId && (
          <p className="text-sm text-[var(--text-muted)]">
            You can try it without an account; it&apos;s kept only until you close the page.{" "}
            <Link href="/auth" className="underline">Sign in</Link> to keep it, and to see it on your phone.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Budget</h1>
          <p className="text-sm text-[var(--text-muted)]">Amounts are per paycheck. Click anything to change it.</p>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-2">
          <PaydayReminder schedule={schedule} />
          {!userId && (
            <p className="text-sm text-[var(--text-muted)]">
              Not saved yet. <Link href="/auth" className="underline font-semibold">Sign in to keep this plan</Link>
            </p>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <PlanView schedule={schedule} onEditCard={editCard} onAddCard={addCard} />
        <div className="lg:sticky lg:top-20">
          <PlanScore schedule={schedule} />
        </div>
      </div>

      {editing?.type === "plan" && (
        <PlanCardModal card={editing.card} newKind={editing.kind} onClose={() => setEditing(null)} />
      )}
      {editing?.type === "occasional" && <OccasionalModal card={editing.card} onClose={() => setEditing(null)} />}
    </div>
  );
}
