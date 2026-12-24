import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearchParams, useOutletContext, Link } from "react-router-dom";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  RefreshCw,
  Search,
  Clock3,
  Star,
  CalendarCheck,
  FileText,
} from "lucide-react";
import { useApiService } from "../../hooks/useAuthWithAxios";
import LiveQueue from "./LiveQueue";
import ClinicView from "./ClinicView";
import Stats, { Trends, Earnings } from "./DoctorDashboardStats";
import { Initials, Badge, time, dateLabel, state, active, shift } from "./DoctorUI";
import VisitPanel, { Next, root } from "./VisitPanel";

function Pager({ page, setPage, more }) {
  if (!page && !more) return null;
  return (
    <div className="dw-pager">
      <button disabled={!page} aria-label="Previous page" onClick={() => setPage(page - 1)}>
        <ChevronLeft size={16} />
      </button>
      Page {page + 1}
      <button disabled={!more} aria-label="Next page" onClick={() => setPage(page + 1)}>
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
function Schedule({ rows, open, dates = false, empty = "No matching appointments" }) {
  if (!rows.length)
    return (
      <div className="dw-empty">
        <CalendarCheck />
        <p>{empty}</p>
      </div>
    );
  return (
    <table className="dw-table">
      <thead>
        <tr>
          <th>Time</th>
          <th>Patient</th>
          <th>Payment</th>
          <th>Status</th>
          <th aria-label="Details" />
        </tr>
      </thead>
      <tbody>
        {rows.map((v) => (
          <tr key={v.id}>
            <td>
              {dates && <small>{dateLabel(v.date)}</small>}
              {time(v.time)}
            </td>
            <td>
              <button onClick={() => open(v)}>
                <Initials name={v.name} />
                <strong>{v.name || "Patient"}</strong>
              </button>
            </td>
            <td>{v.method === "ONLINE" ? "Online" : v.method === "CASH" ? "Cash" : "—"}</td>
            <td>
              <Badge v={v} />
            </td>
            <td>
              <button aria-label={"Open " + v.name + " at " + time(v.time)} onClick={() => open(v)}>
                <ChevronRight size={17} />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
function Calendar({ day, pick }) {
  const first = day.slice(0, 8) + "01",
    offset = (new Date(first + "T12:00Z").getUTCDay() + 6) % 7;
  const next = shift(first, 32).slice(0, 8) + "01";
  return (
    <section className="dw-panel">
      <div className="dw-head">
        <button aria-label="Previous month" onClick={() => pick(shift(first, -1).slice(0, 8) + "01")}>
          <ChevronLeft />
        </button>
        <h2>{dateLabel(day, { month: "long", year: "numeric" })}</h2>
        <button aria-label="Next month" onClick={() => pick(next)}>
          <ChevronRight />
        </button>
      </div>
      <div className="dw-calendar">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((w) => (
          <b key={w}>{w}</b>
        ))}
        {Array.from({ length: 42 }, (_, i) => shift(first, i - offset)).map((d) => (
          <button
            key={d}
            aria-label={dateLabel(d)}
            aria-pressed={day === d}
            className={d.slice(0, 7) !== day.slice(0, 7) ? "muted" : ""}
            onClick={() => pick(d)}
          >
            {+d.slice(-2)}
          </button>
        ))}
      </div>
    </section>
  );
}
function Loading() {
  return (
    <div className="dw-loading" role="status" aria-label="Loading workspace">
      <div />
      <div />
      <div />
      <div />
      <div />
      <div />
    </div>
  );
}
function Failure({ retry }) {
  return (
    <p className="dw-note" role="alert">
      Could not refresh these records. <button onClick={retry}>Retry</button>
    </p>
  );
}

function Records({ mode, open, initial }) {
  const [page, setPage] = useState(0),
    [q, filter] = useState(initial);
  const api = useApiService();
  const reviews = mode === "reviews",
    draft = mode === "prescriptions";
  const [patient, select] = useState(null),
    [notes, edit] = useState("");
  const request = useQuery({
    queryKey: ["doctorSchedule", mode, q, page],
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const result = reviews
        ? await api.get(root + "/reviews", { page }, { signal })
        : await api.post(root + "/patients", { page, q }, { signal });
      return result.data;
    },
  });
  const data = request.data;
  if (patient)
    return (
      <section className="dw-panel dw-draft">
        <h2>Prescription worksheet</h2>
        <strong>
          {patient.name} · {dateLabel(patient.date)}
        </strong>
        <p>Private draft only. Nothing is saved, signed or sent. Leaving this page clears the draft.</p>
        <label>
          Draft instructions
          <textarea value={notes} onChange={(e) => edit(e.target.value)} />
        </label>
        <button
          className="dw-primary"
          onClick={() => {
            select(null);
            edit("");
          }}
        >
          Discard draft
        </button>
      </section>
    );
  return (
    <section className="dw-panel">
      <div className="dw-head">
        <h2>{reviews ? "Patient reviews" : draft ? "Prescription drafts" : "Patient visits"}</h2>
      </div>
      {draft && (
        <p>
          Choose a completed or ongoing visit for a temporary worksheet. This does not issue a prescription.
        </p>
      )}
      {!reviews && (
        <form
          className="dw-search"
          onSubmit={(e) => {
            e.preventDefault();
            filter(e.currentTarget.elements.term.value.trim());
            setPage(0);
          }}
        >
          <input
            name="term"
            maxLength={100}
            defaultValue={initial}
            aria-label="Patient name"
            placeholder="Patient name"
          />
          <button className="dw-primary">
            <Search size={16} /> Search
          </button>
        </form>
      )}
      {request.isError ? (
        <Failure retry={() => request.refetch()} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          {reviews ? (
            data.rows.length ? (
              data.rows.map((r, i) => (
                <article key={i}>
                  <b>
                    <Star size={16} /> {r.stars} / 5
                  </b>{" "}
                  · {r.date?.slice(0, 10)}
                  <p>{r.comment}</p>
                </article>
              ))
            ) : (
              <p>No reviews yet.</p>
            )
          ) : draft ? (
            <>
              {!data.rows.length && <p>No visits found.</p>}
              {data.rows.map((v) => (
                <button
                  key={v.id}
                  className="dw-draftline"
                  onClick={() => select(v)}
                  disabled={!v.started && v.status !== "COMPLETED"}
                >
                  <FileText size={18} />
                  {v.name} · {dateLabel(v.date)} <Badge v={v} />
                </button>
              ))}
            </>
          ) : (
            <Schedule rows={data.rows} open={open} dates />
          )}
          <Pager page={page} setPage={setPage} more={data.more} />
        </>
      )}
    </section>
  );
}

export default function DoctorDashboard({ mode = "dashboard" }) {
  const api = useApiService();
  const { name, connected } = useOutletContext();
  const location = useLocation();
  const [params, update] = useSearchParams();
  const viewDate = params.get("date") || "",
    days = [7, 14, 30].includes(+params.get("days")) ? +params.get("days") : 7;
  const [filter, setFilter] = useState("All"),
    [page, setPage] = useState(0),
    [selected, open] = useState(null);
  const request = useQuery({
    queryKey: ["doctorSchedule", "workspace", viewDate, days],
    queryFn: async ({ signal }) =>
      (await api.get(root, { days, ...(viewDate ? { date: viewDate } : {}) }, { signal })).data,
    refetchInterval: mode==="queue" ? 5000 : ["dashboard", "queue", "calendar", "availability"].includes(mode) ? 15000 : false,
    refetchOnWindowFocus: "always",
    staleTime: 0,
  });
  const board = request.data;
  function choose(key) {
    setFilter(key);
    setPage(0);
  }
  function pick(day) {
    choose("All");
    update({ days: String(days), ...(day ? { date: day } : {}) }, { replace: true });
  }
  function setDays(n) {
    update({ ...Object.fromEntries(params), days: String(n) }, { replace: true });
  }
  if (!board)
    return (
      <div className="dw-home">
        {request.isError ? (
          <>
            <Failure retry={() => request.refetch()} />
            <button onClick={() => pick("")}>Go to today</button>
          </>
        ) : (
          <Loading />
        )}
      </div>
    );
  const { date, today, visits } = board;
  const current = date === today,
    home = mode === "dashboard",
    hour = +board.now.slice(0, 2);
  const queue = visits
    .filter((v) => active(v) && !v.pending && v.arrival && !["SKIPPED","NO_SHOW"].includes(v.phase))
    .sort((a, b) => Number(b.phase==="CALLED") - Number(a.phase==="CALLED") || Number(!!b.started) - Number(!!a.started) || a.arrival - b.arrival);
  const next =
    queue[0] ||
    visits.find((v) => active(v) && !v.pending && (date > today || (current && v.time >= board.now)));
  const list = mode === "queue" ? queue : visits.filter((v) => filter === "All" || state(v) === filter || (filter==="Waiting" && v.phase==="CHECKED_IN" && active(v) && !v.pending));
  const index = Math.max(0, Math.min(page, Math.ceil(list.length / 5) - 1));
  const dayPicker = (
    <div className="dw-day">
      <button aria-label="Previous day" onClick={() => pick(shift(date, -1))}>
        <ChevronLeft size={17} />
      </button>
      <label>
        <CalendarDays size={16} />
        {current ? "Today" : dateLabel(date, { day: "numeric", month: "short" })}
        <input aria-label="Schedule date" type="date" value={date} onChange={(e) => pick(e.target.value)} />
      </label>
      <button aria-label="Next day" onClick={() => pick(shift(date, 1))}>
        <ChevronRight size={17} />
      </button>
    </div>
  );
  const table = (
    <section className="dw-panel dw-agenda">
      <div className="dw-head">
        <h2>{mode === "queue" ? "Live queue" : current ? "Today’s schedule" : "Daily schedule"}</h2>
        {dayPicker}
      </div>
      {filter !== "All" && (
        <button className="dw-reset" onClick={() => choose("All")}>
          {filter} ×
        </button>
      )}
      <Schedule
        rows={list.slice(index * 5, index * 5 + 5)}
        open={open}
        empty={mode === "queue" ? "No checked-in patients" : "No appointments for this selection"}
      />
      <div className="dw-foot">
        <Link to={"/doctor/appointments?date=" + date}>
          Manage appointments <ArrowRight size={15} />
        </Link>
        <Pager page={index} setPage={setPage} more={list.length > (index + 1) * 5} />
      </div>
    </section>
  );
  return (
    <div className="dw-home">
      {request.isError && <Failure retry={() => request.refetch()} />}
      {home && (
        <section className="dw-hero">
          <ClinicView />
          <div>
            <p>
              <CalendarDays size={16} />
              {dateLabel(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <h1>
              Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, Dr. {name.split(" ")[0]}!
            </h1>
            <p>
              {current ? (
                <>
                  You have{" "}
                  <strong>
                    {visits.filter(active).length} active appointment
                    {visits.filter(active).length === 1 ? "" : "s"}
                  </strong>{" "}
                  today.
                </>
              ) : (
                "Viewing " + dateLabel(date)
              )}{" "}
              <button
                aria-label="Refresh schedule"
                title={
                  connected
                    ? "Notifications connected · schedule refreshes every 15 seconds"
                    : "Schedule refreshes every 15 seconds"
                }
                onClick={() => request.refetch()}
              >
                <RefreshCw size={14} />
              </button>
            </p>
          </div>
        </section>
      )}
      {!current && (
        <div className="dw-note">
          {dateLabel(date)} <button onClick={() => pick("")}>Return to today</button>
        </div>
      )}
      {board.activeDay && board.activeDay !== date && (
        <button className="dw-note" onClick={() => pick(board.activeDay)}>
          Open unfinished consultation · {dateLabel(board.activeDay)}
        </button>
      )}
      {home && (
        <>
          <Stats board={board} filter={filter} select={choose} />
          <div className="dw-grid">
            <div className="dw-stack">
              <Next v={next} board={board} open={open} />
              <Link className="dw-openings" to={"/doctor/availability?date=" + date}>
                <Clock3 size={16} />
                {board.available.length} open {board.available.length === 1 ? "slot" : "slots"}{" "}
                {current ? "today" : dateLabel(date, { day: "numeric", month: "short" })}
                <ChevronRight size={16} />
              </Link>
              <Earnings board={board} />
            </div>
            {table}
          </div>
          <Trends board={board} days={days} setDays={setDays} pick={pick} />
        </>
      )}
      {mode === "queue" && (
        <LiveQueue key={date} board={board} open={open} refresh={request.refetch}/>
      )}
      {mode === "calendar" && (
        <div className="dw-grid">
          <Calendar day={date} pick={pick} />
          {table}
        </div>
      )}
      {mode === "availability" && (
        <div className="dw-grid">
          <Calendar day={date} pick={pick} />
          <section className="dw-panel">
            <div className="dw-head">
              <h2>Open times</h2>
              {dayPicker}
            </div>
            <p>
              {board.available.length} open slots · {board.zone}. Temporary checkout holds may apply.
            </p>
            <div className="dw-times">
              {board.available.map((t) => (
                <span key={t}>
                  <Clock3 size={15} />
                  {time(t)}
                </span>
              ))}
            </div>
            <Link to="/doctor/settings/doctor-profile">Manage clinic hours →</Link>
          </section>
        </div>
      )}
      {mode === "earnings" && (
        <>
          <div className="dw-head">
            <h2>Period ending {dateLabel(date)}</h2>
            {dayPicker}
          </div>
          <div className="dw-grid">
            <Earnings board={board} full />
            <Trends board={board} days={days} setDays={setDays} pick={pick} />
          </div>
        </>
      )}
      {["patients", "reviews", "prescriptions"].includes(mode) && (
        <Records key={location.key} mode={mode} initial={location.state?.search || ""} open={open} />
      )}
      {selected && (
        <VisitPanel v={selected} board={board} close={() => open(null)} refresh={() => request.refetch()} />
      )}
    </div>
  );
}
