// Small display helpers for the payday plan pages.

// 1234.5 -> "$1,235"
export function money(value: number): string {
  return "$" + Math.round(value).toLocaleString("en-US");
}

// "2026-11-20" -> "Fri, Nov 20". Read in UTC so the day never shifts with the
// browser's time zone (dates are plain calendar days, see paySchedule.ts).
export function formatDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

// Card colors, the same list as the phone app.
export const CARD_COLORS = [
  "#5572f4", "#22c55e", "#f59e0b", "#a855f7",
  "#ec4899", "#ef4444", "#14b8a6", "#f97316",
];
