import {useEffect, useRef, useState} from "react";
import {Link} from "react-router-dom";
import {useAuth} from "../component/GlobalComponent/AuthProvider";
import {checkoutPath, sendTurn} from "./client";

const prompts = ["Find a doctor", "Check symptoms", "Book appointment", "My appointments"];

export default function Chat() {
  const auth = useAuth();
  const [thread, reset] = useState(0);
  if (auth.loading) return <p role="status">Loading your session…</p>;
  return <Conversation key={JSON.stringify([auth.user?.email, thread])}
    auth={auth} onReset={() => reset(n => n + 1)} />;
}

function Conversation({auth, onReset}) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState(null);
  const [busy, setBusy] = useState(false);
  const [login, setLogin] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(null);
  const log = useRef(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => { log.current.scrollTop = log.current.scrollHeight; }, [messages]);

  async function send(value) {
    const text = value.trim();
    if (!text || active.current) return;
    const request = new AbortController();
    active.current = request;
    const timeout = setTimeout(() => request.abort(), 60000);
    setBusy(true);
    setError("");
    setLogin(false);
    setDraft("");
    setMessages(items => [...items, {text, mine:true}]);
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
      setLogin(result.error_code === "LOGIN_REQUIRED" || result.data?.action === "LOGIN_REQUIRED");
      setMessages(items => [...items, {text: result.response}]);
    } catch (e) {
      setLogin(e.status === 401);
      setError(e.status === 403 ? "Your account cannot perform this action." :
        e.status === 409 ? "Please wait for your previous reply." :
        "No confirmed reply. Check My Appointments before repeating any booking changes.");
    } finally {
      clearTimeout(timeout);
      active.current = null;
      setBusy(false);
    }
  }

  const checkout = checkoutPath(reply?.data);
  const suspended = auth.user?.userStatus === "SUSPENDED";
  const suggestions = reply ? reply.suggestions || [] : prompts;
  return <section aria-label="HeyDoctor assistant" className="mx-auto max-w-2xl p-4 py-8 text-slate-800">
    <div className="flex items-center justify-between gap-4">
      <h1 className="text-2xl font-bold">HeyDoctor assistant</h1>
      <button disabled={busy} className="text-teal-800 underline" onClick={onReset}>New chat</button>
    </div>
    <p className="my-3 text-sm">For emergencies, call local emergency services. AI guidance cannot diagnose you.</p>
    <div role="log" ref={log} className="h-[42vh] overflow-auto rounded-2xl bg-slate-50 p-4">
      <p className="mb-3">How can I help you today?</p>
      {messages.map(({text,mine},i) => <p key={i} className={"mb-3 max-w-[90%] whitespace-pre-wrap break-words rounded-xl p-3 " +
        (mine ? "ml-auto bg-teal-700 text-white" : "bg-white shadow-sm")}>{text}</p>)}
      {busy && <p role="status">Waiting for a reply…</p>}
    </div>
    {error && <p role="alert" className="my-3 text-red-800">{error} <Link className="underline" to="/booking-details">My Appointments</Link></p>}
    {!busy && <div className="my-3 flex flex-wrap gap-2">
      {login ? <LoginPrompt dismiss={() => setLogin(false)}/> : checkout && !error ? suspended || !auth.accessToken ?
        <Link to="/booking-details">View existing appointments</Link> :
        <Link className="rounded-xl bg-teal-700 px-4 py-3 text-white" to={checkout}>Continue to checkout</Link>
      : !error && suggestions.filter(s => typeof s === "string" && s !== "Continue to checkout").map((s,i) =>
        <button key={i} className="rounded-full border border-teal-700 px-3 py-2 text-teal-800" onClick={() => send(s)}>{s}</button>)}
    </div>}
    <form className="mt-3 flex gap-2" onSubmit={e => {e.preventDefault(); send(draft);}}>
      <input className="min-w-0 flex-1 rounded-xl border p-3" aria-label="Message" autoComplete="off"
        placeholder="Type your question" maxLength={5000} value={draft} onChange={e => setDraft(e.target.value)} />
      <button disabled={busy || !draft.trim()} className="rounded-xl bg-teal-700 px-5 text-white disabled:opacity-50">Send</button>
    </form>
  </section>;
}

function LoginPrompt({dismiss}) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    return () => element.close?.();
  }, []);
  return <dialog ref={dialog} onCancel={dismiss} aria-labelledby="chat-login-title"
      className="m-auto w-80 rounded-2xl p-6 shadow-xl backdrop:bg-slate-900/40">
    <h2 id="chat-login-title" className="text-lg font-bold">Log in to continue</h2>
    <p className="my-4">Start a fresh appointment request after login. You can still search for doctors and ask questions as a guest.</p>
    <div className="flex items-center justify-between gap-2">
      <button onClick={dismiss}>Stay as guest</button>
      <Link className="rounded-xl bg-teal-700 px-4 py-2 text-white" state={{from:{pathname:"/assistant"}}} to="/auth/login">Log in</Link>
    </div>
  </dialog>;
}
