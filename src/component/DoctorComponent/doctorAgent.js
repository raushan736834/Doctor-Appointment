const origin = (import.meta.env.VITE_AGENT_URL || "http://localhost:8000").replace(/\/$/, "");

export async function doctorTurn(body, token, signal) {
  const response = await fetch(origin + "/ai/doctor/chat", {
    method: "POST", signal, redirect: "error", credentials: "omit", cache: "no-store",
    headers: {"Content-Type": "application/json", Authorization: "Bearer " + token},
    body: JSON.stringify(body),
  });
  if (!response.ok) throw Object.assign(new Error("Assistant request failed"), {status:response.status});
  const result = await response.json();
  if (!result?.response || (body.draft && !result.draft)) throw Error("Missing answer");
  return result;
}
