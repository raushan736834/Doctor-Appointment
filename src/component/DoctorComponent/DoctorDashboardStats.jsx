import { useState } from "react";
import { CalendarCheck, Hourglass, CheckCheck, CalendarX, Wallet, ChevronRight } from "lucide-react";
import { dateLabel, rupees, state } from "./DoctorUI";
import { Link } from "react-router-dom";

export default function DoctorDashboardStats({ board, filter, select }) {
  const all = board.visits;
  const cards = [
    ["All", "Appointments", all.length, CalendarCheck, "total"],
    ["Waiting", "Waiting", all.filter((v) => ["Waiting","Checked in"].includes(state(v))).length, Hourglass, "arrivals"],
    ["Completed", "Completed", all.filter((v) => state(v) === "Completed").length, CheckCheck, "completed"],
    ["Cancelled", "Cancelled", all.filter((v) => state(v) === "Cancelled").length, CalendarX, "cancelled"],
  ];
  return (
    <div className="dw-stats">
      {cards.map(([key, label, count, Icon, prop]) => {
        const data = board.days.slice(-7).map((d) => d[prop]),
          max = Math.max(...data, 1);
        return (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() => select(filter === key ? "All" : key)}
          >
            <i>
              <Icon size={21} />
            </i>
            <div>
              <span>{label}</span>
              <strong>{count}</strong>
            </div>
            <div
              className="dw-mini"
              title={
                "Last seven days · " +
                (key === "Waiting" ? "check-ins" : label.toLowerCase()) +
                " · " +
                data.join(", ")
              }
            >
              {data.map((n, i) => (
                <b key={i} style={{ height: 2 + (n / max) * 28 + "px" }} />
              ))}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function Trends({ board, days, setDays, pick }) {
  const data = board.days;
  const [hover, set] = useState(null);
  const max = Math.max(4, ...data.map((d) => d.total));
  const axis = Math.ceil(max / 4) * 4;
  const pts = (key) => data.map((d, i) => [(i * 560) / (data.length - 1), 140 - (d[key] / axis) * 136]);
  const line = (key) =>
    pts(key).reduce((path, [x, y], i, arr) => {
      if (!i) return "M0 " + y;
      const [a, b] = arr[i - 1],
        m = (a + x) / 2;
      return path + " C" + m + " " + b + " " + m + " " + y + " " + x + " " + y;
    }, "");
  const focus = data[hover];
  return (
    <section className="dw-panel dw-trends">
      <div className="dw-head">
        <h2>Appointment trends</h2>
        <select value={days} aria-label="Analytics period" onChange={(e) => setDays(+e.target.value)}>
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              {n} days
            </option>
          ))}
        </select>
      </div>
      <div className="dw-legend">
        <span>Appointments</span>
        <span>Completed</span>
      </div>
      <div className="dw-plot" onMouseLeave={() => set(null)}>
        <div className="dw-scale">
          {[4, 3, 2, 1, 0].map((n) => (
            <span key={n}>{(n * axis) / 4}</span>
          ))}
        </div>
        <svg viewBox="0 0 560 140" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="dw-area" x2="0" y2="1">
              <stop stopColor="#15ad92" stopOpacity=".22" />
              <stop offset="1" stopColor="#15ad92" stopOpacity=".015" />
            </linearGradient>
          </defs>
          {[4, 38, 72, 106, 140].map((y) => (
            <path key={y} d={"M0 " + y + "H560"} stroke="#dce7e8" strokeDasharray="4 4" />
          ))}
          <path d={line("total") + " L560 140H0Z"} fill="url(#dw-area)" />
          {["total", "completed"].map((k, i) => (
            <path
              key={k}
              fill="none"
              stroke={i ? "#7193ed" : "#079984"}
              strokeWidth="2.7"
              vectorEffect="non-scaling-stroke"
              d={line(k)}
            />
          ))}
        </svg>
        {data.map((d, i) => (
          <button
            key={d.date}
            style={{ left: (i * 100) / (data.length - 1) + "%", width: 100 / (data.length - 1) + "%" }}
            onFocus={() => set(i)}
            onBlur={() => set(null)}
            onMouseEnter={() => set(i)}
            onClick={() => pick(d.date)}
            aria-label={d.date + ", " + d.total + " appointments, " + d.completed + " completed"}
          >
            {i % Math.ceil(data.length / 7) === 0 && (
              <small>
                {dateLabel(d.date, days === 7 ? { weekday: "short" } : { day: "numeric", month: "short" })}
              </small>
            )}
          </button>
        ))}
        {focus && (
          <output style={{ left: Math.min(78, Math.max(22, (hover * 100) / (data.length - 1))) + "%" }}>
            {dateLabel(focus.date)} · {focus.completed}/{focus.total} completed
          </output>
        )}
      </div>
    </section>
  );
}

export function Earnings({ board, full = false }) {
  const { captured, refunded, unresolved } = board.money;
  return (
    <section className="dw-panel dw-money">
      <div className="dw-head">
        <h2>Online collections</h2>
        <Wallet size={20} />
      </div>
      <strong>{rupees(captured - refunded - unresolved)}</strong>
      <p>
        {dateLabel(board.days[0].date, { day: "numeric", month: "short" })} – {dateLabel(board.date)} · After
        refunds and holds
      </p>
      {full ? (
        <>
          <dl>
            {[
              ["Online captures", captured],
              ["Completed refunds", refunded],
              ["Refunds pending or under review", unresolved],
            ].map(([k, n]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{rupees(n)}</dd>
              </div>
            ))}
          </dl>
          <p>
            Based on payments captured in this period and their current refund status. Excludes cash, fees and
            settlement adjustments.
          </p>
        </>
      ) : (
        <Link to={"/doctor/earnings?date=" + board.date + "&days=" + board.days.length}>
          View breakdown <ChevronRight size={15} />
        </Link>
      )}
    </section>
  );
}
