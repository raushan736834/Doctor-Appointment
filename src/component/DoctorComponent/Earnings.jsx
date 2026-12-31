import Shimmer from "../Shimmer/Shimmer";
import {useState} from "react";
import {useSearchParams} from "react-router-dom";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {ArrowDownLeft, Banknote, CreditCard, Download, RefreshCw, RotateCcw} from "lucide-react";
import {useApiService} from "../../hooks/useAuthWithAxios";
import CashReceipt, {financialDownload} from "../CashReceipt";
import {Modal} from "./DoctorUI";
import "./earnings.css";

const root = "/appointment/doctor/earnings";
const currency = new Intl.NumberFormat("en-IN", {style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2});
const money = paise => currency.format(paise / 100);
const periods = {DAY: "Daily", WEEK: "Weekly", MONTH: "Monthly"};
const tabs = ["Transactions", "Cash pending", "Refunds", "Fee history"];
const dateText = day => new Date(day + "T00:00:00Z").toLocaleDateString("en-IN",
  {day: "numeric", month: "short", year: "numeric", timeZone: "UTC"});

function CollectCash({item, close, refresh}) {
  const api = useApiService();
  const [input, setInput] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const paise = item.paise ?? Number(input) * 100;
  async function confirm(event) {
    event.preventDefault();
    if (busy || !Number.isSafeInteger(paise) || paise <= 0) return;
    setBusy(true);
    setError(false);
    try {
      const response = await api.post(root + "/cash/" + item.visit, {paise, confirmed: true});
      setReceipt(response.data);
      refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return <Modal name="Cash payment" busy={busy} close={close}>
    <div className="earn-confirm">
      <h2>{receipt ? "Cash receipt issued" : "Confirm cash received"}</h2>
      <p>{item.patient} · {dateText(item.day)} · {item.time.slice(0, 5)}</p>
      {receipt ? <>
        <strong>{money(receipt.paise)}</strong>
        <p>Receipt {receipt.number}</p>
        <CashReceipt doctor id={item.visit}/>
        <button className="dw-primary" onClick={close}>Done</button>
      </> : <form onSubmit={confirm}>
        {item.paise == null && <label>Original fee unavailable. Enter the verified amount in rupees.
          <input type="number" required min="1" max="2147483647" step="1" value={input}
            disabled={busy} onChange={e => setInput(e.target.value)}/>
        </label>}
        <strong>{money(paise)}</strong>
        <p>Confirm only after receiving the full amount. This issues a receipt to the booking account.</p>
        {error && <p role="alert">Collection could not be confirmed. Refresh the ledger before collecting again.</p>}
        <div className="earn-tools">
          <button type="button" disabled={busy} onClick={close}>Cancel</button>
          <button className="dw-primary" disabled={busy || paise <= 0} type="submit">Confirm cash received</button>
        </div>
      </form>}
    </div>
  </Modal>;
}

function Ledger({report, tab, select}) {
  const stamp = value => new Date(value).toLocaleString("en-IN", {timeZone: report.zone,
    month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"});
  if (tab === "Cash pending") return <>
    <p>All completed visits awaiting payment · {money(report.outstanding)} known balance</p>
    {report.unknownFees > 0 && <p>{report.unknownFees} older visits need fee verification.</p>}
    {!report.pending.length && <p>No outstanding cash payments.</p>}
    {report.pending.map(row => <div className="earn-line" key={row.visit}>
      <div><strong>{row.patient}</strong><small>{dateText(row.day)} · {row.time.slice(0, 5)}</small></div>
      <b>{row.paise == null ? "Verify fee" : money(row.paise)}</b>
      <button onClick={() => select(row)}>Record cash</button>
    </div>)}
  </>;
  if (tab === "Fee history") return <>
    {!report.fees.length && <p>No fee changes this period.</p>}
    {report.fees.map((row, index) => <div className="earn-line" key={index}>
      <span>{stamp(row.at)}</span><b>{money(row.previous * 100)} → {money(row.updated * 100)}</b>
    </div>)}
  </>;
  const refunds = tab === "Refunds";
  const rows = refunds ? report.entries.filter(row => row.kind === "REFUND") : report.entries;
  return <>
    {!rows.length && <p>No {tab.toLowerCase()} in this period.</p>}
    {rows.map(row => <div key={row.kind + row.reference} className="earn-line">
      <div><strong>{row.kind} · {stamp(row.at)}</strong><small>{row.reference}</small></div>
      <b className={row.paise < 0 ? "earn-negative" : ""}>{money(row.paise)}</b>
      {row.kind === "CASH" && <CashReceipt doctor id={row.visit}/>}
    </div>)}
    {refunds && report.undatedRefunds.length > 0 && <details>
      <summary>Older refunds without a completion date · excluded from period totals</summary>
      {report.undatedRefunds.map(row => <div key={row.visit} className="earn-line">
        <span>{row.reference}</span><b>{money(row.paise)}</b>
      </div>)}
    </details>}
  </>;
}

export default function Earnings() {
  const api = useApiService();
  const client = useQueryClient();
  const [params] = useSearchParams();
  const [period, setPeriod] = useState("MONTH");
  const [date, setDate] = useState(params.get("date") || "");
  const [tab, setTab] = useState(tabs[0]);
  const [item, select] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [failed, fail] = useState(false);
  const query = useQuery({
    queryKey: ["earnings", period, date], gcTime: 0, staleTime: 0, retry: false,
    queryFn: async ({signal}) => (await api.get(root, {period, ...(date && {date})}, {signal})).data,
  });
  const report = query.data;
  function refresh() {
    client.invalidateQueries({queryKey: ["earnings"]});
    client.invalidateQueries({queryKey: ["bookings"]});
  }
  async function download(format) {
    setExporting(true);
    fail(false);
    try {
      await financialDownload(api, root + "/statement/" + format, {period, date: report.range.start},
        "HeyDoctor-" + report.range.start + "-" + period + "." + format);
    } catch {
      fail(true);
    } finally {
      setExporting(false);
    }
  }
  return <main className="dw-home earn">
    <div className="dw-head">
      <div className="earn-tools">{Object.entries(periods).map(([value, label]) =>
        <button key={value} aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}</div>
      <div className="earn-tools">
        <input aria-label="Date in reporting period" type="date" value={date || report?.today || ""}
          onChange={e => setDate(e.target.value)}/>
        <button aria-label="Refresh collections" onClick={refresh}><RefreshCw size={16}/></button>
      </div>
    </div>
    {query.isError ? <p role="alert">Could not load collections. <button onClick={() => query.refetch()}>Retry</button></p> :
      !report ? <Shimmer variant="table" label="Loading collections…"/> : <>
      <section className="earn-hero">
        <div><span>Net collections</span><h1>{money(report.net)}</h1>
          <p>{dateText(report.range.start)} – {dateText(report.range.end)} · {report.zone}</p></div>
        <div className="earn-tools">{["csv","pdf"].map(format =>
          <button key={format} disabled={exporting} onClick={() => download(format)}>
            <Download size={16}/>{format.toUpperCase()}
          </button>)}</div>
      </section>
      {failed && <p role="alert">Statement download failed. Please try again.</p>}
      <section className="earn-stats">
        {[[ArrowDownLeft,"Gross collections",report.gross], [CreditCard,"Online",report.online],
          [Banknote,"Cash received",report.cash], [RotateCcw,"Completed refunds",report.refunds]]
          .map(([Icon, label, value]) => <div key={label}><Icon size={19}/><span>{label}</span><b>{money(value)}</b></div>)}
      </section>
      <section className="dw-panel">
        <nav className="earn-tools" aria-label="Financial records">{tabs.map(label =>
          <button key={label} aria-pressed={label === tab} onClick={() => setTab(label)}>
            {label}{label === "Cash pending" && " (" + report.pending.length + ")"}
          </button>)}</nav>
        <Ledger report={report} tab={tab} select={select}/>
      </section>
    </>}
    {item && <CollectCash item={item} refresh={refresh} close={() => select(null)}/>}
  </main>;
}
