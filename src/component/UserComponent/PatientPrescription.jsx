import Shimmer from "../Shimmer/Shimmer";
import {useState} from "react";
import {Link} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {useApiService} from "../../hooks/useAuthWithAxios";

export async function downloadPrescription(api, path, version) {
  const blob = await api.get(path + "/" + version + "/pdf", {}, {responseType: "blob"});
  if (!(blob instanceof Blob) || blob.type !== "application/pdf") throw new Error("Invalid PDF");
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "HeyDoctor-prescription-v" + version + ".pdf";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function PatientPrescription({id}) {
  const api = useApiService();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const path = "/appointment/user/appointments/" + id + "/prescription";
  const query = useQuery({enabled: open, staleTime: 0, gcTime: 0, retry: false,
    queryKey: ["bookings", "prescription", id],
    queryFn: async ({signal}) => (await api.get(path, {}, {signal})).data});
  const active = query.data?.at(-1);
  async function download() {
    setError(false);
    setBusy(true);
    try { await downloadPrescription(api, path, active.version); }
    catch { setError(true); await query.refetch(); }
    finally { setBusy(false); }
  }
  return <div className="mt-4 rounded-xl bg-teal-50 p-4">
    <button className="font-semibold text-teal-800" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      {open ? "Hide prescription" : "View prescription"}
    </button>
    {open && <div className="mt-2 space-y-2">
      {query.isPending ? <Shimmer variant="text" label="Loading prescription…"/> : query.isError ?
        <p role="alert">Prescription unavailable. <button onClick={() => query.refetch()}>Retry</button></p> :
        !active ? <p>No prescription issued for this appointment.</p> : <>
          <ul>{[...query.data].reverse().map(row => <li key={row.version}>
            Version {row.version} · {row.status.toLowerCase()} · {new Date(row.issuedAt).toLocaleDateString()}
          </li>)}</ul>
          {active.status === "ACTIVE" &&
            <button className="block font-semibold text-teal-800" disabled={busy} onClick={download}>Download prescription PDF</button>}
          <Link className="block underline" to="/verify-prescription">Verify a prescription</Link>
        </>}
      {error && <p role="alert">Download unavailable. Check the current prescription status.</p>}
    </div>}
  </div>;
}
