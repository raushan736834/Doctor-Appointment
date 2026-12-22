import { useQueryClient } from "@tanstack/react-query";
import { invalidateVisits } from "../query/client";
import { useState, useRef, useEffect } from "react";
import { symptomResult } from "./SymptomResult";
import { checkoutPath, sendTurn } from "./client";

// The active cards carry the detailed choices. Keep the transcript concise.
function readable(result) {
  const data = result.data;
  if (data?.urgency === "EMERGENCY") return result.response.replaceAll("**", "");
  if (data?.booking_summary) return "Review your selection before reserving.";
  if (data?.doctors?.length)
    return (
      "Showing " +
      data.doctors.length +
      (data.doctors.length === 1 ? " matching doctor." : " matching doctors.")
    );
  if (data?.available_slots?.length && data.date) return "Choose an available time on " + data.date + ".";
  return result.response.replaceAll("**", "");
}

export default function useChat(auth, session) {
  const client = useQueryClient();
  const { messages, setMessages, reply, setReply } = session;
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [login, setLogin] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(null);

  useEffect(() => () => active.current?.abort(), []);
  async function send(value, label) {
    const text = value.trim();
    if (!text || active.current) return;
    const request = new AbortController();
    active.current = request;
    const timeout = setTimeout(() => request.abort(), 60000);
    setBusy(true);
    setError("");
    setLogin(false);
    setDraft("");
    setMessages((items) => [...items, { text: label || text, mine: true }]);
    try {
      let result;
      const thread = reply?.conversation_id ?? session.pending?.conversationId;
      const started = Date.now();
      try {
        result = await sendTurn(text, thread, auth.accessToken, request.signal);
      } catch (e) {
        // A 401 means Spring rejected identity before the turn was processed.
        if (e.status !== 401 || !auth.accessToken || request.signal.aborted) throw e;
        const fresh = await auth.refreshToken();
        if (!fresh || request.signal.aborted) throw e;
        result = await sendTurn(text, thread, fresh, request.signal);
      }
      if (request.signal.aborted) return;
      setReply(result);
      const stage = result.conversation_state;
      if (
        auth.accessToken &&
        (["CANCEL_APPOINTMENT", "RESCHEDULE_APPOINTMENT"].includes(result.intent) ||
          ["PAYMENT_PENDING", "BOOKING_CONFIRMED", "BOOKING_FAILED", "SESSION_EXPIRED"].includes(stage) ||
          result.data?.action === "CHECKOUT")
      )
        invalidateVisits(client);
      if (
        session.pending &&
        ["PAYMENT_PENDING", "BOOKING_CONFIRMED", "BOOKING_FAILED", "SESSION_EXPIRED"].includes(stage)
      ) {
        session.finish(session.pending.hold.slotId);
      } else if (auth.accessToken && result.data?.urgency !== "EMERGENCY" && checkoutPath(result.data)) {
        const ttl = result.remaining_ms ?? 300000;
        if (Number.isInteger(ttl) && ttl > 0 && ttl <= 300000)
          session.remember(result.data, started + ttl, result.conversation_id);
      }
      setLogin(result.error_code === "LOGIN_REQUIRED" || result.data?.action === "LOGIN_REQUIRED");
      setMessages((items) => [...items, { text: readable(result), symptom: symptomResult(result.data) }]);
    } catch (e) {
      setLogin(e.status === 401);
      setError(
        e.status === 403
          ? "Your account cannot perform this action."
          : e.status === 409
            ? "Please wait for your previous reply."
            : "No confirmed reply. Check My Appointments before repeating any booking changes.",
      );
    } finally {
      clearTimeout(timeout);
      active.current = null;
      setBusy(false);
    }
  }

  function clear() {
    setDraft("");
    setLogin(false);
    setError("");
  }
  return { messages, reply, draft, setDraft, busy, login, setLogin, error, send, clear };
}
