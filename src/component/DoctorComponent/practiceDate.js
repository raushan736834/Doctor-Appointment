export const practiceToday = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());

export function validStart(value) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) || value > practiceToday()) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
