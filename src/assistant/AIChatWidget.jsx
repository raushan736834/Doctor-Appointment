import Shimmer from "../component/Shimmer/Shimmer";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { MessageCircle, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import "./assistant.css";
import { useAssistantSession } from "./AssistantSession";

const Chat = lazy(() => import("./Chat"));

export default function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const launcher = useRef(null);
  const panel = useRef(null);
  const session = useAssistantSession();
  const ready = session.pending && session.reply?.data?.urgency !== "EMERGENCY";

  const restoreFocus = useRef(false);
  function minimize() {
    restoreFocus.current = true;
    setOpen(false);
  }

  useEffect(() => {
    if (!open) {
      if (restoreFocus.current) launcher.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
      return;
    }
    panel.current?.focus({ preventScroll: true });
    function onEscape(event) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector("dialog[open]") || event.target.closest?.('[role="dialog"]')) return;
      // A quick-action button can unmount and return browser focus to the body.
      if (event.target === document.body || panel.current?.contains(event.target)) minimize();
    }
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open]);

  return (
    <>
      <div className="hd-launcher" hidden={open}>
        <button ref={launcher} aria-expanded={open} aria-controls="hd-widget" onClick={() => setOpen(true)}>
          <MessageCircle size={20} /> Ask HeyDoctor
          {ready && <span className="hd-dot" aria-label="Checkout pending" />}
        </button>
        <Link to="/assistant" aria-label="Open full assistant">
          <ArrowUpRight size={19} />
        </Link>
      </div>
      <aside
        id="hd-widget"
        ref={panel}
        tabIndex={-1}
        hidden={!open}
        aria-label="Assistant window"
        className="hd-widget"
      >
        {open && (
          <Suspense fallback={<Shimmer variant="text" label="Loading assistant…"/>}>
            <Chat minimize={minimize} />
          </Suspense>
        )}
      </aside>
    </>
  );
}
