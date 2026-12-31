import { useEffect, useReducer } from "react";

// Spring converts the original clinic time to an absolute deadline.
export function withinWindow(row, now = Date.now()) {
  return Number.isFinite(row?.rescheduleUntil) && now <= row.rescheduleUntil;
}

// Refresh open menus and dialogs at the first millisecond past the cutoff.
export function useRescheduleWindow(rows) {
  const [, refresh] = useReducer(n => n + 1, 0);
  const now = Date.now();
  const next = rows?.reduce((earliest, row) =>
    withinWindow(row, now) ? Math.min(earliest, row.rescheduleUntil) : earliest, Infinity);
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    let timer;
    function check() {
      const remaining = next - Date.now() + 1;
      if (remaining <= 0) refresh();
      else timer = setTimeout(check, Math.min(remaining, 2147483647));
    }
    check();
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [next]);
  return row => withinWindow(row, now);
}
