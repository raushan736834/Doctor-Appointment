import { useEffect, useState } from "react";

export function useRemainingSeconds(deadline) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline]);
  return deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
}

export default function ReservationCountdown({ deadline }) {
  const seconds = useRemainingSeconds(deadline);
  if (!deadline) return null;
  return (
    <div
      role="timer"
      className={
        "mb-3 rounded-xl px-4 py-3 font-medium tabular-nums " +
        (seconds <= 60 ? "bg-amber-100 text-amber-950" : "bg-teal-50 text-teal-900")
      }
    >
      {seconds
        ? "Time left to book " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
        : "Reservation expired"}
    </div>
  );
}
