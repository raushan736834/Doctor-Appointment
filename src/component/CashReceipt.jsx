import {useState} from "react";
import {useApiService} from "../hooks/useAuthWithAxios";

export async function financialDownload(api, path, params, filename) {
  const blob = await api.get(path, params, {responseType: "blob"});
  const type = filename.endsWith(".pdf") ? "application/pdf" : "text/csv";
  if (!(blob instanceof Blob) || !blob.type.startsWith(type) || !blob.size) throw Error();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export default function CashReceipt({id, doctor = false}) {
  const api = useApiService();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function download() {
    setBusy(true);
    setFailed(false);
    const path = doctor ? "/appointment/doctor/earnings/cash/" + id :
      "/appointment/user/appointments/" + id + "/cash-receipt";
    try {
      await financialDownload(api, path, {}, "HeyDoctor-receipt-" + id + ".pdf");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <button type="button" className="font-semibold text-teal-800" disabled={busy} onClick={download}>
      {busy ? "Downloading…" : "Download cash receipt"}
    </button>
    {failed && <p role="alert">Receipt unavailable. Please try again.</p>}
  </div>;
}
