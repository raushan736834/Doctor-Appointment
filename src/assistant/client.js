const origin = (import.meta.env.VITE_AGENT_URL || "http://localhost:8000").replace(/\/$/, "");
const identifier = /^[a-zA-Z0-9_-]{1,255}$/;

export async function sendTurn(message, conversationId, token, signal) {
  const response = await fetch(origin + "/ai/chat", {
    method: "POST",
    credentials: token ? "omit" : "include",
    redirect: "error",
    cache: "no-store",
    signal,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: JSON.stringify({ message, conversation_id: conversationId }),
  });
  if (!response.ok) throw Object.assign(new Error("Chat failed"), { status: response.status });
  const body = await response.json();
  if (!body?.success || typeof body.response !== "string" || !body.conversation_id)
    throw new Error("Invalid chat response");
  return body;
}

function validId(id) {
  return typeof id === "string" && identifier.test(id);
}

export function checkoutPath(data) {
  if (
    data?.action !== "CHECKOUT" ||
    data.booking_confirmed !== false ||
    !validId(data.slotId) ||
    !validId(data.doctorId)
  )
    return null;
  return "/assistant/checkout/" + data.doctorId + "/" + data.slotId;
}

export async function readReservation(api, doctorId, slotId, signal) {
  if (!validId(doctorId) || !validId(slotId)) throw new Error("Invalid reservation");
  const started = Date.now();
  const result = await api.post("/api/slots/checkout", { slotId }, { signal });
  const hold = result?.data;
  if (
    !result?.success ||
    hold?.slotId !== slotId ||
    hold.doctorId !== doctorId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(hold.slotDate) ||
    !/^\d{2}:\d{2}(:\d{2})?$/.test(hold.slotTime) ||
    !hold.zone ||
    !Number.isInteger(hold.remainingMs) ||
    hold.remainingMs > 300000 ||
    started + hold.remainingMs <= Date.now()
  )
    throw new Error("Invalid reservation");
  return {
    doctorId,
    slotId,
    selectedDate: hold.slotDate,
    selectedTimeSlot: hold.slotTime + " (" + hold.zone + ")",
    expiresAt: started + hold.remainingMs,
  };
}
