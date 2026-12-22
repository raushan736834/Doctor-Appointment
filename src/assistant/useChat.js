import { useState, useRef, useEffect } from "react";
import { symptomResult } from "./SymptomResult";
import { checkoutPath, sendTurn } from "./client";

// The active cards carry the detailed choices. Keep the transcript concise.
function readable(result) {
  const data = result.data;
  if (data?.urgency === "EMERGENCY") return result.response.replaceAll("**", "");
  if (data?.booking_summary) return "Review your selection before reserving.";
  if (data?.doctors?.length) return "Showing " + data.doctors.length + (data.doctors.length === 1 ? " matching doctor." : " matching doctors.");
  if (data?.available_slots?.length && data.date) return "Choose an available time on " + data.date + ".";
  return result.response.replaceAll("**", "");
}

export default function useChat(auth, session) {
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
      try {
        result = await sendTurn(text, reply?.conversation_id, auth.accessToken, request.signal);
      } catch (e) {
        // A 401 means Spring rejected identity before the turn was processed.
        if (e.status !== 401 || !auth.accessToken || request.signal.aborted) throw e;
        const fresh = await auth.refreshToken();
        if (!fresh || request.signal.aborted) throw e;
        result = await sendTurn(text, reply?.conversation_id, fresh, request.signal);
      }
      if (request.signal.aborted) return;
      setReply(result);
      if (auth.accessToken && result.data?.urgency !== "EMERGENCY" && checkoutPath(result.data)) session?.remember(result.data);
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
