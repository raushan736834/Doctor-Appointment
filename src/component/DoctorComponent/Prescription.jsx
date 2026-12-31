import Shimmer from "../Shimmer/Shimmer";
import {useId, useState} from "react";
import {useSearchParams} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {useApiService} from "../../hooks/useAuthWithAxios";
import {Modal} from "./DoctorUI";
import {downloadPrescription} from "../UserComponent/PatientPrescription";
import "./prescription.css";

const templatePath = "/appointment/doctor/prescription-templates";
const fields = [
  ["name", "Medicine name", 120], ["strength", "Strength", 100], ["dosage", "Dosage", 100],
  ["frequency", "Frequency", 120], ["duration", "Duration", 100],
  ["instructions", "Administration instructions", 500],
];
// Names only. Strength and directions must be entered by the clinician.
const commonNames = [
  "Amlodipine", "Amoxicillin", "Atorvastatin", "Cetirizine", "Ibuprofen",
  "Levothyroxine", "Metformin", "Omeprazole", "Paracetamol", "Salbutamol",
];
const blankMedicine = () => Object.fromEntries(fields.map(([key]) => [key, ""]));
const blankForm = () => ({medicines: [blankMedicine()], advice: "", followUp: ""});
const privateQuery = {gcTime: 0, staleTime: 0, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false};

function MedicineRows({form}) {
  return <ol className="rx-review">{form.medicines.map((medicine, i) => <li key={i}>
    <strong>{medicine.name} · {medicine.strength}</strong>
    <p>{medicine.dosage} · {medicine.frequency} · {medicine.duration}</p>
    <p>{medicine.instructions}</p>
  </li>)}</ol>;
}

function PrescriptionEditor({workspace, templates, save, removeTemplate, createTemplate, download, busy, error, reload}) {
  const namesId = useId();
  const latest = workspace.history.at(-1);
  const [form, setForm] = useState(() => latest?.form || blankForm());
  const [reason, setReason] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [source, setSource] = useState("");
  const [review, setReview] = useState(null);
  const [selected, pick] = useState(null);
  const historyEntry = selected ? workspace.history.find(row => row.version === selected) : latest;
  const references = [...templates.map(t => t.form), ...workspace.previous.map(p => p.form)];
  const names = [...new Set([...commonNames, ...references.flatMap(record =>
    record.medicines.map(medicine => medicine.name))])].sort();
  const referenceOptions = [
    ...templates.map(t => ({key: "t" + t.id, label: t.name, form: t.form})),
    ...workspace.previous.map((p, i) => ({key: "p" + i,
      label: "Previous prescription · " + new Date(p.issuedAt).toLocaleString(), form: p.form})),
  ];
  const reference = referenceOptions.find(r => r.key === source);
  function changeMedicine(index, field, value) {
    setForm(previous => ({...previous, medicines: previous.medicines.map((medicine, i) =>
      i === index ? {...medicine, [field]: value} : medicine)}));
  }
  return <div className="rx-editor">
    {error && <p role="alert">{error} <button type="button" onClick={reload}>Reload prescription</button></p>}
    {historyEntry && <div className="rx-history">
      <label>Version history<select value={historyEntry.version} onChange={e => pick(Number(e.target.value))}>
        {workspace.history.map(r => <option key={r.version} value={r.version}>
          Version {r.version} · {r.revoked ? "Revocation" : new Date(r.issuedAt).toLocaleString()}
        </option>)}
      </select></label>
      <p>{historyEntry.revoked ? "Revoked" : historyEntry.version === latest.version ? "Active" :
        workspace.history[historyEntry.version]?.revoked ? "Revoked" : "Superseded"} · {historyEntry.doctor}</p>
      {historyEntry.reason && <p>{historyEntry.reason}</p>}
      <MedicineRows form={historyEntry.form}/>
      {historyEntry.form.advice && <p>{historyEntry.form.advice}</p>}
      {historyEntry.form.followUp && <p>Follow-up · {historyEntry.form.followUp}</p>}
      {!latest.revoked && historyEntry.version === latest.version &&
        <button type="button" disabled={busy} onClick={() => download(latest.version)}>Download current PDF</button>}
    </div>}
    {!workspace.ready && <p>Authorization requires your medical registration details and the clinic signing keys.</p>}
    <div className="rx-tools">
      <label>Templates and previous prescriptions
        <select value={source} onChange={e => setSource(e.target.value)}>
          <option value="">Choose a reference</option>
          {referenceOptions.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select>
      </label>
      {reference && <><MedicineRows form={reference.form}/>
        <button type="button" onClick={() => setForm(current => ({...current, medicines: reference.form.medicines}))}>
          Replace medicine rows with this reference
        </button></>}
      {source.startsWith("t") && reference && <button type="button" disabled={busy}
        onClick={async () => { if (await removeTemplate(source.slice(1))) setSource(""); }}>Delete selected template</button>}
    </div>
    <form onSubmit={e => {e.preventDefault(); setReview("authorize");}}>
      <datalist id={namesId}>{names.map(name => <option key={name} value={name}/>)}</datalist>
      {form.medicines.map((medicine, index) => <fieldset key={index} className="rx-medicine">
        <legend>Medicine {index + 1}</legend>
        {fields.map(([key, name, limit]) => <label key={key}>{name}
          <input required maxLength={limit} list={key === "name" ? namesId : undefined}
            value={medicine[key]} onChange={e => changeMedicine(index, key, e.target.value)}/>
        </label>)}
        {form.medicines.length > 1 && <button type="button" onClick={() => setForm(current => ({
          ...current, medicines: current.medicines.filter((_, i) => i !== index),
        }))}>Remove medicine {index + 1}</button>}
      </fieldset>)}
      <button type="button" disabled={form.medicines.length >= 20}
        onClick={() => setForm(current => ({...current, medicines: [...current.medicines, blankMedicine()]}))}>
        Add medicine
      </button>
      <label>Additional advice<textarea maxLength={2000} value={form.advice ?? ""}
        onChange={e => setForm({...form, advice: e.target.value})}/></label>
      <label>Follow-up date<input type="date" value={form.followUp ?? ""}
        onChange={e => setForm({...form, followUp: e.target.value})}/></label>
      {latest && <label>Reason for change<textarea required maxLength={500} value={reason}
        onChange={e => setReason(e.target.value)}/></label>}
      <div className="rx-actions">
        <button type="submit" className="cw-primary" disabled={!workspace.ready || busy}>
          {latest ? "Review replacement" : "Review prescription"}
        </button>
        {latest && !latest.revoked && <button type="button" disabled={!reason.trim() || busy}
          onClick={() => setReview("revoke")}>Review revocation</button>}
      </div>
    </form>
    <form onSubmit={async e => {
      e.preventDefault();
      if (await createTemplate(templateName, {medicines: form.medicines})) setTemplateName("");
    }}>
      <label>Template name<input required maxLength={80} value={templateName}
        onChange={e => setTemplateName(e.target.value)}/></label>
      <button type="submit" disabled={busy}>Save medicine rows as a template</button>
    </form>
    {review && <Modal busy={busy} name="Review prescription" close={() => setReview(null)}>
      <h2>{review === "revoke" ? "Revoke current prescription" : "Authorize prescription"}</h2>
      <p>Patient · <strong>{workspace.patient}</strong></p>
      <p>Registration · {workspace.registration} · {workspace.council}</p>
      {review === "revoke" && latest && <MedicineRows form={latest.form}/>}
      {review === "revoke" ? <p>The current PDF will be withdrawn and the booking account will receive a notification.</p> : <>
        <MedicineRows form={form}/>
        {form.advice && <p>{form.advice}</p>}
        {form.followUp && <p>Follow-up · {form.followUp}</p>}
        <p>I reviewed these medicines and instructions for {workspace.patient}.</p>
      </>}
      {reason.trim() && <p>Reason · {reason}</p>}
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={busy} onClick={() => setReview(null)}>Back to editing</button>
      <button type="button" className="cw-primary" disabled={busy} onClick={async () => {
        const ok = await save(review, {expectedVersion: latest?.version ?? 0, attest: true, reason,
          form: review === "authorize" ? {...form, followUp: form.followUp || null} : null});
        if (ok) setReview(null);
      }}>{review === "revoke" ? "Confirm revocation" : "Confirm authorization"}</button>
    </Modal>}
  </div>;
}

export default function Prescription({id}) {
  const api = useApiService();
  const [params] = useSearchParams();
  const [open, setOpen] = useState(() => params.has("prescription"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = "/appointment/doctor/consultations/" + id + "/prescription";
  const query = useQuery({...privateQuery, enabled: open, queryKey: ["prescription", id],
    queryFn: async ({signal}) => (await api.get(path, {}, {signal})).data});
  const templates = useQuery({...privateQuery, enabled: open, queryKey: ["prescription-templates"],
    queryFn: async ({signal}) => (await api.get(templatePath, {}, {signal})).data});
  async function run(action, refresh) {
    setBusy(true);
    setError("");
    try {
      await action();
      if (refresh) await refresh({throwOnError: true});
      return true;
    } catch (e) {
      setError(e.status === 409 ? "The prescription or template changed. Reload before trying again." :
        e.status === 400 ? "Check all medicine fields, your registration details, and the follow-up date." :
          "The action could not be confirmed. Reload to check the current state.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return <section className="rx-panel" id="prescription">
    <h2>Prescription</h2>
    <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      {open ? "Close prescription workspace" : "Open prescription workspace"}
    </button>
    {open && (query.isError ? <p role="alert">Prescription unavailable. <button onClick={() => query.refetch()}>Retry</button></p> :
      !query.data ? <Shimmer variant="text" label="Loading prescription…"/> : <>
      {templates.isError && <p role="alert">Templates are unavailable. <button onClick={() => templates.refetch()}>Retry</button></p>}
      <PrescriptionEditor key={query.data.history.length} workspace={query.data} templates={templates.data ?? []}
        busy={busy} error={error} reload={() => run(async () => {}, query.refetch)}
        save={(action, payload) => run(() => api.post(path + "/" + action, payload), query.refetch)}
        createTemplate={(name, form) => run(() => api.post(templatePath, {name, form}), templates.refetch)}
        removeTemplate={template => run(() => api.delete(templatePath + "/" + template), templates.refetch)}
        download={version => run(() => downloadPrescription(api, path, version))}/>
      </>)}
  </section>;
}
