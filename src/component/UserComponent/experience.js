export function experience(value) {
  if (!/^(0|[1-9][0-9]?)$/.test(String(value))) return "Not specified";
  return String(value) === "1" ? "1 year" : value + " years";
}
