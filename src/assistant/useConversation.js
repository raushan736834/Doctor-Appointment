import { useEffect, useRef } from "react";
import { useAssistantSession } from "./AssistantSession";

// Each view has its own scroll pane. Both use the same account-scoped request.
export default function useConversation() {
  const session = useAssistantSession();
  const { messages, busy } = session.chat;
  const log = useRef(null);
  useEffect(() => {
    const pane = log.current;
    if (!pane) return;
    const turns = pane.querySelectorAll("[data-turn]");
    const last = turns[turns.length - 1];
    pane.scrollTop = last && !busy && !session.receipt
      ? Math.max(0, last.offsetTop - 78)
      : pane.scrollHeight;
  }, [messages, busy, session.receipt]);

  return { ...session.chat, log };
}
