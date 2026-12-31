import {useState} from "react";
import {useApiService} from "../../hooks/useAuthWithAxios";

const messages = {
  ACTIVE: "This code belongs to an active prescription. It does not verify the contents of the copy you are viewing.",
  SUPERSEDED: "This version has been replaced. Request the latest PDF from HeyDoctor.",
  REVOKED: "This prescription code was revoked. Contact the prescribing clinic.",
  UNKNOWN: "No prescription matches this code.",
};

export default function VerifyPrescription() {
  const api = useApiService();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function verify(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const {data} = await api.post("/api/public/prescriptions/verify", {code: code.trim()});
      setMessage(messages[data.status] || "Status unavailable.");
    } catch {
      setMessage("Verification unavailable. Check the code and try again.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="mx-auto max-w-2xl px-5 py-16">
    <h1 className="mb-3 text-3xl font-bold text-teal-950">Verify a prescription</h1>
    <p className="mb-6">Enter the verification code printed on the PDF.</p>
    <form className="grid gap-4" onSubmit={verify}>
      <label className="grid gap-2">Verification code
        <input className="rounded-lg border p-3" required autoComplete="off" spellCheck={false}
          pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
          value={code} onChange={e => {setCode(e.target.value); setMessage("");}}/>
      </label>
      <button className="justify-self-start rounded-lg bg-teal-800 px-6 py-3 text-white" disabled={busy}>
        {busy ? "Checking…" : "Check status"}
      </button>
    </form>
    {message && <p className="mt-5" role="status">{message}</p>}
  </main>;
}
