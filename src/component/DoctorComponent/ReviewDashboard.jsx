import Shimmer from "../Shimmer/Shimmer";
import {useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {Star, Flag, MessageCircle, CheckCircle2} from "lucide-react";
import {useApiService} from "../../hooks/useAuthWithAxios";
import "./reviews.css";

const root = "/appointment/doctor/reviews";
const reasons = {HARASSMENT:"Harassment", SPAM:"Spam", DISCRIMINATION:"Discrimination", PRIVACY:"Privacy concern", OTHER:"Other abuse"};
const monthName = (month, format = "long") => new Date(month + "-01T00:00:00Z")
  .toLocaleDateString("en-IN", {month:format, year:format === "long" ? "numeric" : undefined, timeZone:"UTC"});
const percent = value => value == null ? "—" : value + "%";

function ReviewSummary({overall, months, stars, filter}) {
  const [selection, setSelection] = useState(null);
  const selected = months.find(m => m.month === selection) || months.at(-1);
  return <div className="rv-insights">
    <section className="dw-panel">
      <div className="rv-score">
        <div><span>Overall rating</span><strong><Star fill="currentColor" size={24}/>{overall.average?.toFixed(1) ?? "—"} <small>/ 5</small></strong></div>
        <div><span>Total reviews</span><strong>{overall.total}</strong></div>
        <div><span>Satisfaction</span><strong>{percent(overall.satisfaction)}</strong></div>
      </div>
      <p>Four and five stars count toward satisfaction.</p>
      {[5,4,3,2,1].map(n => {
        const count = overall.counts[n - 1];
        return <button className="rv-bar" key={n} aria-pressed={stars === n}
          aria-label={"Filter by " + n + " stars"} onClick={() => filter(stars === n ? 0 : n)}>
          <span>{n} ★</span><i><b style={{width: (100 * count / (overall.total || 1)) + "%"}}/></i><span>{count}</span>
        </button>;
      })}
    </section>
    <section className="dw-panel">
      <h2>Monthly rating</h2>
      {selected && <p aria-live="polite">{monthName(selected.month)} · {selected.stats.total} reviews
        {selected.stats.total > 0 && " · " + selected.stats.average.toFixed(1) + " / 5 · " + percent(selected.stats.satisfaction) + " satisfied"}</p>}
      <div className="rv-trend">
        {months.map(({month, stats}) => <button key={month} aria-pressed={selected?.month === month}
          aria-label={monthName(month) + ", " + stats.total + " reviews"} onClick={() => setSelection(month)}>
          <span>{stats.average?.toFixed(1) ?? "—"}</span>
          <i><b style={{height: (stats.average || 0) * 20 + "%"}}/></i>
          <span>{monthName(month, "short")}</span>
        </button>)}
      </div>
    </section>
  </div>;
}

function ReviewCard({row, options, refresh}) {
  const api = useApiService();
  const [action, setAction] = useState("");
  const [choice, choose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState(false);
  const replying = action === "reply";
  function open(next) {
    setAction(next);
    choose("");
    fail(false);
  }
  async function save(e) {
    e.preventDefault();
    if (!choice || busy) return;
    setBusy(true);
    fail(false);
    try {
      const path = root + "/" + row.id + "/" + action;
      if (replying) await api.put(path, {code: choice});
      else await api.post(path, {reason: choice});
      open("");
      await refresh();
    } catch {
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  return <article className="rv-card">
    <div className="rv-meta"><strong aria-label={row.stars + " out of 5"}>{"★".repeat(row.stars)}{"☆".repeat(5-row.stars)}</strong>
      <time>{row.date?.slice(0,10)}</time>{!row.publishComment && row.comment && <span>Comment hidden from public view</span>}</div>
    <p>{row.comment || "Rating only"}</p>
    {row.reply && <blockquote><b>Public reply</b><p>{row.reply}</p></blockquote>}
    <div className="rv-actions">
      <button disabled={busy} onClick={() => open("reply")}><MessageCircle size={16}/>{row.reply ? "Change reply" : "Respond"}</button>
      {row.moderation ? <span><CheckCircle2 size={16}/>Report · {row.moderation.toLowerCase()}</span> :
        <button disabled={busy} onClick={() => open("report")}><Flag size={16}/>Report abuse</button>}
    </div>
    {action && <form onSubmit={save}>
      <label>{replying ? "Choose a public reply" : "Reason for reporting"}
        <select value={choice} required disabled={busy} onChange={e => choose(e.target.value)}>
          <option value="">Select an option</option>
          {replying ? options.map(o => <option key={o.code} value={o.code}>{o.text}</option>) :
            Object.entries(reasons).map(([code,text]) => <option key={code} value={code}>{text}</option>)}
        </select>
      </label>
      {replying && choice && <blockquote>{options.find(o => o.code === choice)?.text}</blockquote>}
      {error && <p role="alert">Action could not be confirmed. Refresh before trying again.</p>}
      <div className="rv-actions">
        <button className="dw-primary" type="submit" disabled={busy || !choice}>{replying ? "Publish reply" : "Send report"}</button>
        <button type="button" disabled={busy} onClick={() => open("")}>Cancel</button>
      </div>
    </form>}
  </article>;
}

export default function ReviewDashboard() {
  const api = useApiService();
  const client = useQueryClient();
  const [page, setPage] = useState(0);
  const [stars, setStars] = useState(0);
  const query = useQuery({queryKey:["doctor-reviews", stars, page], gcTime:0, staleTime:0,
    queryFn: async ({signal}) => (await api.get(root, {stars, page}, {signal})).data});
  function filter(value) {
    setStars(value);
    setPage(0);
  }
  const data = query.data;
  if (query.isError) return <p role="alert">Reviews unavailable. <button onClick={() => query.refetch()}>Retry</button></p>;
  if (!data) return <Shimmer variant="list" label="Loading reviews…"/>;
  return <div className="dw-home rv-page">
    <ReviewSummary overall={data.overall} months={data.months} stars={stars} filter={filter}/>
    <section className="dw-panel">
      <div className="dw-head">
        <h2>Patient feedback</h2>
        <select aria-label="Filter reviews by rating" value={stars} onChange={e => filter(Number(e.target.value))}>
          <option value="0">All ratings</option>
          {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} star{n === 1 ? "" : "s"}</option>)}
        </select>
      </div>
      {!data.rows.length && <p>{stars ? "No reviews with this rating." : "No reviews yet."}</p>}
      {data.rows.map(row => <ReviewCard key={row.id} row={row} options={data.options}
        refresh={() => client.invalidateQueries({queryKey:["doctor-reviews"]})}/>)}
      {(page > 0 || data.more) && <div className="dw-pager">
        <button disabled={!page} onClick={() => setPage(page-1)}>Previous</button>Page {page+1}
        <button disabled={!data.more} onClick={() => setPage(page+1)}>Next</button>
      </div>}
    </section>
  </div>;
}
