import useChat from "./useChat";
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth } from "../component/GlobalComponent/AuthProvider";
import { checkoutPath } from "./client";

const Context = createContext(null);
const key = "heydoctor.assistant.pending";

function restore(owner) {
  try {
    const item = JSON.parse(sessionStorage.getItem(key));
    if (owner && item?.owner === owner && item.until > Date.now() && checkoutPath(item.hold)) return item;
  } catch {
    /* Browser storage is optional. */
  }
  return null;
}

export function AssistantSession({ children }) {
  const { user, loading } = useAuth();
  const owner = user?.email;
  return (
    <Thread key={owner || "guest"} owner={owner} loading={loading}>
      {children}
    </Thread>
  );
}

function Thread({ owner, loading, children }) {
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState(null);
  const [pending, setPending] = useState(() => restore(owner));
  const [receipt, setReceipt] = useState(null);
  const [generation, reset] = useState(0);
  useEffect(() => {
    if (loading) return;
    try {
      if (pending && owner) sessionStorage.setItem(key, JSON.stringify(pending));
      else sessionStorage.removeItem(key);
    } catch {
      /* Retain in memory. */
    }
    if (!pending) return;
    const timer = setTimeout(() => setPending(null), Math.max(0, pending.until - Date.now()));
    return () => clearTimeout(timer);
  }, [pending, owner, loading]);

  const remember = useCallback(
    (hold, until = Date.now() + 300000, conversationId) => {
      if (!owner || !checkoutPath(hold)) return;
      const { slotId, doctorId } = hold;
      setPending((prior) => {
        const same = prior?.hold.slotId === slotId && prior?.hold.doctorId === doctorId;
        return {
          owner, hold: { action: "CHECKOUT", slotId, doctorId, booking_confirmed: false },
          conversationId: conversationId ?? (same ? prior.conversationId : undefined),
          until: same ? Math.min(prior.until, until) : until,
        };
      });
      setReceipt(null);
    },
    [owner],
  );
  const finish = useCallback((slotId, id) => {
    setPending((item) => (item?.hold.slotId === slotId ? null : item));
    if (id) setReceipt(id);
  }, []);
  const auth = useAuth();
  const chat = useChat(auth, { messages, setMessages, reply, setReply, remember, pending, finish });
  function newChat() {
    if (chat.busy) return;
    chat.clear();
    setMessages([]);
    setReply(null);
    setReceipt(null);
    reset((i) => i + 1);
  }
  return (
    <Context.Provider
      value={{
        chat,
        reply,
        pending,
        receipt,
        remember,
        finish,
        generation,
        newChat,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useAssistantSession() {
  return useContext(Context);
}
