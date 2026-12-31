import Shimmer from "../component/Shimmer/Shimmer";
import { useRemainingSeconds } from "../checkout/ReservationCountdown";
import { Suspense, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  CalendarPlus,
  HeartPulse,
  House,
  ShieldCheck,
  SquarePen,
  Stethoscope,
  Activity,
  ArrowRight,
  Clock3,
  Maximize2,
  Minus,
} from "lucide-react";
import { useAuth } from "../component/GlobalComponent/AuthProvider";
import { useAssistantSession } from "./AssistantSession";
import BookingCards from "./BookingCards";
import { lazyWithToasts } from "../lazyWithToasts";
import VoiceInput from "./VoiceInput";
import useConversation from "./useConversation";
import ChatMessage from "./ChatMessage";
import TypingIndicator from "./TypingIndicator";
import LoginRequiredModal from "./LoginRequiredModal";
import { checkoutPath } from "./client";
import companion from "./companion.svg";
import "./assistant.css";

const Receipt = lazyWithToasts(() => import("./Receipt"));

const prompts = [
  ["Find a doctor", Stethoscope, "mint"],
  ["Check symptoms", Activity, "peach"],
  ["Book appointment", CalendarPlus, "violet"],
  ["My appointments", CalendarDays, "sky"],
];

export default function Chat({ minimize }) {
  const auth = useAuth();
  const session = useAssistantSession();
  if (auth.loading) return <Shimmer variant="text" label="Loading your session…"/>;
  return (
    <Conversation
      key={JSON.stringify([auth.user?.email, session.generation])}
      auth={auth}
      minimize={minimize}
    />
  );
}

function Hold({ pending, current }) {
  const seconds = useRemainingSeconds(pending.until);
  if (seconds <= 0) return null;
  return (
    <aside className="hd-hold">
      <span>
        <Clock3 size={18} /> Estimated hold · {Math.floor(seconds / 60)}:
        {String(seconds % 60).padStart(2, "0")}
      </span>
      <Link to={checkoutPath(pending.hold)}>
        {current ? "Continue to checkout" : "Resume checkout"} <ArrowRight size={16} />
      </Link>
    </aside>
  );
}

function Conversation({ auth, minimize }) {
  const session = useAssistantSession();
  const { messages, reply, draft, setDraft, busy, login, setLogin, error, log, send } = useConversation();
  const input = useRef(null);
  const data = reply?.data;
  const emergency = data?.urgency === "EMERGENCY";
  const checkout = checkoutPath(session.pending?.hold);
  const cards = data?.selection === "doctor" || data?.available_slots?.length || data?.booking_summary;
  const welcome = !messages.length && !session.receipt;
  const suggestions = Array.isArray(reply?.suggestions) ? reply.suggestions : [];
  const showHold =
    checkout && !login && !emergency && auth.accessToken && auth.user?.userStatus !== "SUSPENDED";
  function submit(e) {
    e.preventDefault();
    if (!busy && draft.trim()) {
      send(draft);
      input.current?.focus();
    }
  }
  const composer = (
    <div className="hd-composer">
      <form onSubmit={submit}>
        <textarea
          ref={input}
          rows={1}
          aria-label="Message"
          autoComplete="off"
          maxLength={5000}
          placeholder="Ask a health question or describe your symptoms…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
          }}
        />
        <VoiceInput
          key={String(busy)}
          disabled={busy}
          onText={(text) => setDraft((old) => [old, text].filter(Boolean).join(" ").slice(0, 5000))}
        />
        <button className="hd-send" disabled={busy || !draft.trim()} title="Send">
          <ArrowUp size={23} strokeWidth={2.4} />
          <span className="sr-only">Send</span>
        </button>
      </form>
      <p className="hd-safety">
        <ShieldCheck size={15} /> AI guidance cannot diagnose you. For emergencies, call local emergency
        services.
      </p>
    </div>
  );

  return (
    <section aria-label="HeyDoctor assistant" className={"hd-chat " + (welcome ? "hd-welcome" : "hd-thread")}>
      <div className="hd-top">
        <Link to="/" className="hd-brand">
          <i>
            <HeartPulse size={23} />
          </i>
          HeyDoctor
        </Link>
        <span className="hd-title">AI Assistant</span>
        {!minimize && (
          <Link className="hd-home" to="/" aria-label="Home">
            <House size={17} />
            <span>Home</span>
          </Link>
        )}
        <button
          disabled={busy}
          className="hd-new"
          onClick={() => {
            if (welcome) {
              setDraft("");
              input.current?.focus();
            } else session.newChat();
          }}
        >
          <SquarePen size={16} /> New chat
        </button>
        {minimize && (
          <>
            <Link className="hd-icon" to="/assistant" aria-label="Expand assistant" title="Expand assistant">
              <Maximize2 size={17} />
            </Link>
            <button
              className="hd-icon"
              onClick={minimize}
              aria-label="Minimize assistant"
              title="Minimize assistant"
            >
              <Minus size={20} />
            </button>
          </>
        )}
      </div>
      {welcome ? (
        <div className="hd-start">
          <img src={companion} className="hd-bot" alt="" />
          <h1>
            How can I help you <em>today?</em>
          </h1>
          <p>Ask a health question, find a doctor or manage your visits.</p>
          <div className="hd-prompts">
            {prompts.map(([label, Icon, tone]) => (
              <button className={tone} key={label} onClick={() => send(label)}>
                <i>
                  <Icon size={23} />
                </i>
                <ArrowUpRight className="hd-corner" size={17} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          {showHold && <Hold pending={session.pending} />}
          {showHold && session.pending.conversationId && (
            <button className="hd-suggestion" disabled={busy} onClick={() => send("Check booking status")}>
              Check booking status
            </button>
          )}
          {composer}
        </div>
      ) : (
        <>
          <h1 className="sr-only">HeyDoctor assistant</h1>
          <div role="log" aria-label="Conversation" ref={log} className="hd-scroll">
            <div className="hd-history">
              {messages.map((message, i) => (
                <ChatMessage key={i} message={message} />
              ))}
              {busy && <TypingIndicator />}
              {error && (
                <p role="alert" className="hd-urgent">
                  {error}{" "}
                  <Link className="underline" to="/booking-details">
                    My Appointments
                  </Link>
                </p>
              )}
              {!busy && !emergency && (
                <>
                  {session.receipt && (
                    <Suspense fallback={<Shimmer variant="text" label="Loading receipt…"/>}>
                      <Receipt key={session.receipt} id={session.receipt} />
                    </Suspense>
                  )}
                  {!error && !login && (
                    <div className="hd-controls">
                      <BookingCards data={data} send={send} />
                      {!cards &&
                        suggestions
                          .filter(
                            (s) =>
                              typeof s === "string" && s !== "Continue to checkout" && s !== "Choose date",
                          )
                          .map((s, i) => (
                            <button key={i} className="hd-suggestion" onClick={() => send(s)}>
                              {s}
                            </button>
                          ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="hd-dock">
            {showHold && <Hold pending={session.pending} current={checkoutPath(data) === checkout} />}
            {composer}
          </div>
        </>
      )}
      {login && !emergency && <LoginRequiredModal dismiss={() => setLogin(false)} />}
    </section>
  );
}
