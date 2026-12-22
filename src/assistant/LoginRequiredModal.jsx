import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

export default function LoginRequiredModal({ dismiss }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    return () => element.close?.();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={dismiss}
      aria-labelledby="chat-login-title"
      className="m-auto w-80 rounded-2xl p-6 shadow-xl backdrop:bg-slate-900/40"
    >
      <h2 id="chat-login-title" className="text-lg font-bold">
        Log in to continue
      </h2>
      <p className="my-4">
        Start a fresh appointment request after login. You can still search for doctors and ask questions as a
        guest.
      </p>
      <div className="flex items-center justify-between gap-2">
        <button onClick={dismiss}>Stay as guest</button>
        <Link
          className="rounded-xl bg-teal-700 px-4 py-2 text-white"
          state={{ from: { pathname: "/assistant" } }}
          to="/auth/login"
        >
          Log in
        </Link>
      </div>
    </dialog>
  );
}
