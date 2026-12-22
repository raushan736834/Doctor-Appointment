import DeliveryFailures from "./DeliveryFailures";
import { useEffect, useState } from "react";
import { useApiService } from "../../hooks/useAuthWithAxios";

const root = "/admin/broadcasts";
const groups = { PATIENTS: "Active patients", DOCTORS: "Approved doctors", ALL: "Patients and doctors" };
const empty = { audience: "", title: "", message: "" };
const field = "block w-full border rounded-lg p-2 mt-1";
const button = "bg-indigo-700 text-white px-4 py-2 rounded-lg disabled:opacity-40";

export default function BroadcastPanel() {
  const api = useApiService();
  const [schedule, setSchedule] = useState("");
  const [draft, setDraft] = useState(empty);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let current = true;
    let timer;
    async function load() {
      try {
        const { data } = await api.get(root);
        if (!current) return;
        if (!Array.isArray(data)) throw new Error();
        setHistory(data);
        setFailed(false);
        if (data.some((job) => job.state === "QUEUED")) timer = setTimeout(load, 5000);
      } catch {
        if (current) setFailed(true);
      }
    }
    load();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [api, revision]);

  async function edit() {
    setBusy(true);
    setError("");
    try {
      await api.delete(root + "/" + preview.id);
      setPreview(null);
    } catch (e) {
      if (e.status === 404) setPreview(null);
      else if (e.status === 409) {
        setDraft(empty);
        setSchedule("");
        setPreview(null);
        refresh((n) => n + 1);
        setNotice("This broadcast was already accepted. Check its progress below.");
      } else setError("Could not discard the preview. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const scheduledAt = schedule ? new Date(schedule).getTime() : null;
    if (!preview && schedule && (!scheduledAt || scheduledAt <= Date.now())) {
      setError("Choose a future delivery time.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = preview
        ? await api.post(root + "/" + preview.id + "/confirm")
        : await api.post(root + "/preview", {
            ...draft,
            ...(scheduledAt ? { scheduledAt } : {}),
            title: draft.title.trim(),
            message: draft.message.trim(),
          });
      if (!result.success || !result.data?.id) throw new Error();
      if (!preview) {
        setPreview(result.data);
        return;
      }
      setNotice("Broadcast accepted. Check inbox delivery below.");
      setPreview(null);
      setDraft(empty);
      setSchedule("");
      refresh((n) => n + 1);
    } catch (e) {
      if (e.status === 429)
        setError(
          preview
            ? "Please wait before confirming another broadcast."
            : "Too many open previews. Wait for an earlier preview to expire.",
        );
      else if (preview && [404, 409].includes(e.status)) {
        setPreview(null);
        setError("Preview expired or unavailable. Preview the message again.");
      } else
        setError(
          preview
            ? "Could not confirm delivery. Retry this same confirmation or check recent broadcasts."
            : "Could not prepare the preview.",
        );
    } finally {
      setBusy(false);
    }
  }
  function bind(name) {
    return { value: draft[name], onChange: (event) => setDraft({ ...draft, [name]: event.target.value }) };
  }
  return (
    <section className="bg-white p-5 rounded-2xl border space-y-4 mb-6">
      <h1 className="text-xl font-bold">Broadcast an announcement</h1>
      <p>Use for general updates only. Leave out patient information and medical details.</p>
      <form onSubmit={submit} className="space-y-3">
        {!preview ? (
          <fieldset disabled={busy} className="space-y-3">
            <label className="block">
              Audience
              <select required className={field} {...bind("audience")}>
                <option value="">Select an audience</option>
                {Object.entries(groups).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-sm">
              Excludes admins, suspended or blocked accounts and unapproved doctors. Dual-role accounts count
              as doctors.
            </p>
            <label className="block">
              Title
              <input required maxLength={120} className={field} {...bind("title")} />
            </label>
            <label className="block">
              Message
              <textarea required rows={4} maxLength={1000} className={field} {...bind("message")} />
            </label>
            <label className="block">
              Schedule delivery (optional)
              <input
                type="datetime-local"
                className={field}
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
              />
            </label>
            <p className="text-sm">
              Local time ({Intl.DateTimeFormat().resolvedOptions().timeZone}). Leave blank to send after
              confirmation. Accounts that opt out are excluded.
            </p>
            <small>{draft.message.length} / 1000</small>
          </fieldset>
        ) : (
          <div className="p-4 bg-indigo-50 rounded-lg break-words">
            <p>
              {groups[preview.audience]} · {preview.recipients} recipients
            </p>
            <p>
              {preview.scheduledAt
                ? "Scheduled for " + new Date(preview.scheduledAt).toLocaleString()
                : "Send after confirmation"}
            </p>
            <h2 className="font-bold mt-3">{preview.title}</h2>
            <p className="whitespace-pre-wrap">{preview.message}</p>
            <p className="mt-4 text-sm">Preview expires in 15 minutes. Sending cannot be undone.</p>
            {!preview.recipients && <p>No eligible accounts. Choose another audience.</p>}
          </div>
        )}
        <button
          className={button}
          disabled={
            busy ||
            !draft.audience ||
            !draft.title.trim() ||
            !draft.message.trim() ||
            (preview && preview.recipients === 0)
          }
        >
          {preview ? "Confirm broadcast" : "Preview recipients"}
        </button>
        {preview && (
          <button className="ml-4" disabled={busy} type="button" onClick={edit}>
            Edit
          </button>
        )}
      </form>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <DeliveryFailures refresh={() => refresh((n) => n + 1)} />
      <div className="flex justify-between border-t pt-4">
        <h2 className="font-bold">Recent broadcasts</h2>
        <button onClick={() => refresh((n) => n + 1)}>Refresh broadcasts</button>
      </div>
      {failed ? (
        <p role="alert">Could not load broadcast history.</p>
      ) : !history.length ? (
        <p>No broadcasts yet.</p>
      ) : (
        history.map((job) => (
          <details key={job.id} className="border rounded-lg p-3 break-words">
            <summary className="cursor-pointer">
              {job.title} · {groups[job.audience]} · {job.state} · {job.stored}/{job.recipients} saved to
              inboxes · {job.skipped} skipped
            </summary>
            {job.scheduledAt && <p>Scheduled for {new Date(job.scheduledAt).toLocaleString()}</p>}
            <p>
              {job.actor} · {new Date(job.confirmedAt).toLocaleString()}
            </p>
            <p className="whitespace-pre-wrap">{job.message}</p>
          </details>
        ))
      )}
    </section>
  );
}
