"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fetchScore, planDebtMonthly, planStoryContext, scoreFormData, streamNarrative, todayInTimezone, type PaySchedule } from "@/lib/api";
import { MoneyField } from "@/components/plan/MoneyField";
import { analytics } from "@/lib/analytics";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";

// The health score for the payday plan. The plan gives pay, rent, bills, loan
// payments and goals; the score also needs two numbers the plan can't know:
// total debt owed and total savings. Re-scores a moment after the plan changes,
// then streams the AI story, which is told the plan (per paycheck, weekly number).

const METRICS = [
  { key: "savings_rate", label: "What's left after everything", value: (v: number) => `${v}% of pay` },
  { key: "debt_to_income", label: "Share of pay going to loans", value: (v: number) => `${v}%` },
  { key: "emergency_fund_months", label: "How long savings would last", value: (v: number) => `${v} months` },
  { key: "housing_ratio", label: "Share of pay going to rent", value: (v: number) => `${v}%` },
] as const;

const STATUS_CLASS: Record<string, string> = {
  danger: "text-[var(--danger)]",
  warning: "text-[var(--warning)]",
  ok: "text-[var(--ok)]",
  good: "text-[var(--good)]",
};

export function PlanScore({ schedule }: { schedule: PaySchedule }) {
  const cards = useStore((s) => s.budgetCards);
  const log = useStore((s) => s.distributionLog);
  const profile = useStore((s) => s.financialProfile);
  const setFinancialProfile = useStore((s) => s.setFinancialProfile);
  const { metrics, metricScores, overallScore, mirror, narrativeText, narrativeLoading } = useStore();
  const { setResults, setNarrativeText, appendNarrative, setNarrativeLoading } = useStore();

  // The form shows until the two numbers are answered, or while editing them.
  // (Derived, not stored: a signed-in user's profile can arrive after the page loads.)
  const [userEditing, setUserEditing] = useState(false);
  const editing = userEditing || !profile.profileComplete;
  const [debtTotal, setDebtTotal] = useState(0);
  const [savingsTotal, setSavingsTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = todayInTimezone(schedule.payTimezone);
  const form = useMemo(() => scoreFormData(cards, log, profile, schedule, today), [cards, log, profile, schedule, today]);
  const debtMonthly = planDebtMonthly(cards, schedule, today);

  // Re-score 1.5 s after the plan or the profile changes. Coming back to the
  // page with the same numbers keeps the score and story already shown.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!profile.profileComplete || (schedule.paycheckAmount ?? 0) <= 0) return;
    const { lastScoredForm, overallScore: shownScore } = useStore.getState();
    if (shownScore !== null && lastScoredForm === JSON.stringify(form)) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(runScore, 1500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);

  async function runScore() {
    setLoading(true);
    setError(null);
    setNarrativeText("");
    try {
      const result = await fetchScore(form);
      setResults(result.metrics, result.metric_scores, result.overall_score, result.mirror);
      useStore.getState().setLastScoredForm(JSON.stringify(form));
      analytics.track("plan_score_calculated");
      setNarrativeLoading(true);
      streamNarrative(
        {
          form_data: form,
          metrics: result.metrics,
          metric_scores: result.metric_scores,
          overall_score: result.overall_score,
          mirror: result.mirror,
          provider: "",
          api_key: "",
          plan_context: planStoryContext(cards, schedule, today),
        },
        (chunk) => appendNarrative(chunk),
      )
        .catch(() => {})
        .finally(() => setNarrativeLoading(false));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't calculate your score. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function saveProfile() {
    // Monthly loan payments come from the plan's loan bills, not from here.
    setFinancialProfile({ debtTotal, savingsTotal, debtMonthly: 0, profileComplete: true });
    setUserEditing(false);
  }

  if (editing) {
    return (
      <div className="card space-y-4">
        <div>
          <h2 className="text-lg font-bold">Score your plan</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Two numbers your plan can&apos;t know. Rough is fine; you can change them any time.
          </p>
        </div>
        <MoneyField label="Total debt you owe" value={debtTotal} onChange={setDebtTotal} hint="Loans and card balances together. 0 if none." />
        <MoneyField label="Total savings" value={savingsTotal} onChange={setSavingsTotal} hint="Money you could use in an emergency." />
        <p className="text-xs text-[var(--text-muted)]">
          Monthly loan payments come from the loan bills on your plan ({money(debtMonthly)} a month now).
        </p>
        <button type="button" onClick={saveProfile} className="btn-primary w-full py-2.5">
          {profile.profileComplete ? "Save" : "Get my score"}
        </button>
      </div>
    );
  }

  return (
    <div className="card space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--text-muted)]">Health score</p>
          {overallScore !== null && mirror ? (
            <p className="text-4xl font-extrabold">
              {Math.round(overallScore)}
              <span className="text-base font-semibold text-[var(--text-muted)]"> / 100 · {mirror.label}</span>
            </p>
          ) : (
            <p className="text-lg font-semibold text-[var(--text-muted)]">{loading ? "Calculating…" : "Not calculated yet"}</p>
          )}
        </div>
        {loading && overallScore !== null && <span className="text-xs text-[var(--text-muted)]">Updating…</span>}
      </div>

      {error && (
        <div className="text-sm text-[var(--danger)]">
          {error}{" "}
          <button type="button" className="underline" onClick={runScore}>
            Try again
          </button>
        </div>
      )}

      {metrics && metricScores && (
        <div className="space-y-2">
          {METRICS.map((m) => {
            const entry = metricScores[m.key];
            return (
              <div key={m.key} className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {m.label}: <span className="font-semibold">{m.value(metrics[m.key])}</span>
                </span>
                <span className={`font-semibold shrink-0 ${STATUS_CLASS[entry.status] ?? ""}`}>{entry.score} / 25</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-xs text-[var(--text-muted)]">
        <span>
          Debt {money(profile.debtTotal)} ({money(debtMonthly)} a month) · Savings {money(profile.savingsTotal)}
        </span>
        <button type="button" className="font-semibold text-[var(--brand)]" onClick={() => { setDebtTotal(profile.debtTotal); setSavingsTotal(profile.savingsTotal); setUserEditing(true); }}>
          Edit
        </button>
      </div>

      {(narrativeText || narrativeLoading) && (
        <div className="border-t border-[var(--border)] pt-4">
          <p className="text-sm font-semibold mb-2">✦ Your story</p>
          {narrativeText ? (
            <div className="prose-vitals text-sm text-[var(--text)]">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{narrativeText}</ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)] animate-pulse">Writing your story…</p>
          )}
        </div>
      )}
    </div>
  );
}
