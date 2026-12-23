import { useState } from "react";
function curve(points) {
  return points
    .map(([x, y], i) => {
      if (!i) return "M" + x + "," + y;
      const [left, prev] = points[i - 1],
        mid = (x + left) / 2;
      return "C" + mid + "," + prev + " " + mid + "," + y + " " + x + "," + y;
    })
    .join(" ");
}
export default function Trends({ stats, period, setPeriod }) {
  const [hover, focus] = useState(null);
  const data = Object.entries(stats.trend || {})
    .sort()
    .map(([key, total]) => [key, total, stats.cancellationTrend?.[key] ?? 0]);
  const max = Math.max(4, ...data.map((a) => a[1]));
  const unit = 10 ** Math.floor(Math.log10(max / 4));
  const step = Math.ceil(max / 4 / unit) * unit;
  const x = (i) => (data.length === 1 ? 300 : (i * 600) / (data.length - 1));
  const y = (n) => 185 - (175 * n) / (step * 4);
  const path = (j) => curve(data.map((d, i) => [x(i), y(d[j])]));
  const selected = data[hover];
  const ticks = Array.from({ length: 7 }, (_, j) => Math.round((j * (data.length - 1)) / 6));
  return (
    <section className="hd-card hd-trends">
      <div className="hd-row">
        <h2>Appointment trends</h2>
        <select
          aria-label="Trend period"
          value={period}
          onChange={(e) => {
            focus(null);
            setPeriod(Number(e.target.value));
          }}
        >
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              Last {n} days
            </option>
          ))}
        </select>
      </div>
      <div className="hd-legend">
        <span>Bookings</span>
        <span>Cancellations</span>
      </div>
      <div className="hd-plot">
        {[0, 1, 2, 3, 4].map((i) => (
          <small key={i} style={{ top: y(step * i) / 2 + "%" }}>
            {step * i}
          </small>
        ))}
        <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="hdarea" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#13ad91" stopOpacity=".23" />
              <stop offset="1" stopColor="#13ad91" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((i) => (
            <line
              key={i}
              x1={0}
              y1={y(i * step)}
              x2={600}
              y2={y(i * step)}
              stroke="#dee7e6"
              strokeDasharray="4 5"
            />
          ))}
          {data.length > 1 && <path fill="url(#hdarea)" d={path(1) + " L600 185 L0 185 Z"} />}
          {[1, 2].map((j) => (
            <g key={j} stroke={j === 1 ? "#088873" : "#f18b55"} fill="white">
              <path
                d={path(j)}
                fill="none"
                strokeWidth={j === 1 ? 3 : 2.5}
                vectorEffect="non-scaling-stroke"
              />
              {data.map(
                (d, i) =>
                  (data.length <= 7 || i === hover) && (
                    <circle
                      key={i}
                      cx={x(i)}
                      cy={y(d[j])}
                      r={hover === i ? 5 : 3.7}
                      strokeWidth={2}
                      vectorEffect="non-scaling-stroke"
                    />
                  ),
              )}
            </g>
          ))}
        </svg>
        {data.map(([date, total, cancel], i) => (
          <button
            key={date}
            aria-label={date + ": " + total + " bookings, " + cancel + " cancellations"}
            onMouseEnter={() => focus(i)}
            onMouseLeave={() => focus(null)}
            onFocus={() => focus(i)}
            onBlur={() => focus(null)}
            onClick={() => focus(i)}
            style={{ left: x(i) / 6 + "%", width: 100 / Math.max(7, data.length) + "%" }}
          >
            {ticks.includes(i) && (
              <time className={ticks.indexOf(i) % 2 ? "hd-minor" : ""}>
                {data.length === 1
                  ? date.slice(5)
                  : new Date(date + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </time>
            )}
          </button>
        ))}
        {selected && (
          <div className="hd-tip" style={{ left: Math.min(78, Math.max(22, x(hover) / 6)) + "%" }}>
            {selected[0]}
            <br />
            {selected[1]} bookings
            <br />
            {selected[2]} cancellations
          </div>
        )}
      </div>
    </section>
  );
}
