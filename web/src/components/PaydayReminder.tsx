"use client";

import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { nextPaydayFrom, todayString, type PayFrequency, type PaySchedule } from "@vitals/shared";
import { analytics } from "@/lib/analytics";

// "Add paydays to my calendar": downloads a repeating all-day event (an .ics
// file) for the person's own calendar. Nothing is stored on our side.
// The event links to the Budget page with utm_source=reminder, so a visit that
// comes from the reminder shows up in analytics (a sign someone came back).
//
// Two ways to use it:
// - On Budget, with the saved schedule: one click, nothing to type.
// - On the score results (no plan yet): asks for the next payday and how often.

const LINK = "https://myfinancevitals.app/budget?utm_source=reminder";

// 2026-11-14 -> 20261114
function icsDate(date: string): string {
  return date.replace(/-/g, "");
}

// How the calendar repeats the event, matching the app's payday rules.
function repeatRule(firstPayday: string, frequency: PayFrequency): string {
  if (frequency === "biweekly") return "FREQ=WEEKLY;INTERVAL=2";
  // The 15th and the last day of every month.
  if (frequency === "semimonthly") return "FREQ=MONTHLY;BYMONTHDAY=15,-1";
  // Monthly. Late-month paydays move to the month's last day in shorter months,
  // as the app does: "the 30th, or the last day if the month is shorter".
  const year = Number(firstPayday.slice(0, 4));
  const month = Number(firstPayday.slice(5, 7));
  const day = Number(firstPayday.slice(8, 10));
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day === lastDayOfMonth) return "FREQ=MONTHLY;BYMONTHDAY=-1"; // paid on the last day
  if (day <= 28) return `FREQ=MONTHLY;BYMONTHDAY=${day}`;
  return `FREQ=MONTHLY;BYMONTHDAY=${day},-1;BYSETPOS=1`;
}

function buildIcs(firstPayday: string, frequency: PayFrequency): string {
  const start = new Date(firstPayday + "T00:00:00Z");
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Vitals//Payday reminder//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@myfinancevitals.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDate(firstPayday)}`,
    `DTEND;VALUE=DATE:${icsDate(end)}`,
    `RRULE:${repeatRule(firstPayday, frequency)}`,
    "SUMMARY:Payday: check your budget (Vitals)",
    `DESCRIPTION:A minute: see what you can spend this paycheck. ${LINK}`,
    `URL:${LINK}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

function download(firstPayday: string, frequency: PayFrequency) {
  const file = new Blob([buildIcs(firstPayday, frequency)], { type: "text/calendar" });
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = "vitals-paydays.ics";
  a.click();
  URL.revokeObjectURL(url);
}

const DONE_TEXT = "Calendar file downloaded. Open it to add your paydays to your calendar.";

export function PaydayReminder({ schedule }: { schedule?: PaySchedule }) {
  const [open, setOpen] = useState(false);
  const [payday, setPayday] = useState("");
  const [frequency, setFrequency] = useState<PayFrequency>("biweekly");
  const [done, setDone] = useState(false);

  function handleAddFromPlan() {
    if (!schedule) return;
    download(nextPaydayFrom(schedule, todayString()), schedule.frequency);
    analytics.track("reminder_set", { frequency: schedule.frequency, from: "budget" });
    setDone(true);
  }

  if (done) {
    return <p className="text-sm text-[var(--text-muted)]">{DONE_TEXT}</p>;
  }

  // Budget page: the schedule is already known, so one click.
  if (schedule) {
    return (
      <button type="button" onClick={handleAddFromPlan} className="btn-secondary inline-flex items-center gap-2 text-sm">
        <CalendarPlus size={15} />
        Add paydays to my calendar
      </button>
    );
  }

  function handleOpen() {
    setOpen(true);
    analytics.track("reminder_opened");
  }

  function handleAdd() {
    if (!payday) return;
    download(payday, frequency);
    analytics.track("reminder_set", { frequency, from: "results" });
    setDone(true);
  }

  if (!open) {
    return (
      <button type="button" onClick={handleOpen} className="btn-secondary inline-flex items-center gap-2 text-sm">
        <CalendarPlus size={15} />
        Remind me to check in on payday
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--border)] p-4 space-y-3">
      <div className="flex flex-col sm:flex-row gap-3">
        <label className="text-sm flex-1">
          <span className="label">Your next payday</span>
          <input type="date" value={payday} onChange={(e) => setPayday(e.target.value)} className="input" />
        </label>
        <label className="text-sm flex-1">
          <span className="label">You get paid</span>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as PayFrequency)}
            className="input"
          >
            <option value="biweekly">Every 2 weeks</option>
            <option value="semimonthly">Twice a month (15th and last day)</option>
            <option value="monthly">Once a month</option>
          </select>
        </label>
      </div>
      <button type="button" onClick={handleAdd} disabled={!payday} className="btn-primary text-sm disabled:opacity-40">
        Add to my calendar
      </button>
      <p className="text-xs text-[var(--text-muted)]">Goes into your own calendar. We don&apos;t store your date.</p>
    </div>
  );
}
