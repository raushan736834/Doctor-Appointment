import Shimmer from "../Shimmer/Shimmer";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { money } from "./ReportControls";
export function Badge({ value }) {
  return (
    <span className={"hd-badge b-" + value}>
      {String(value ?? "Unknown")
        .toLowerCase()
        .replaceAll("_", " ")}
    </span>
  );
}
export default function Preview({ name, request }) {
  const visits = name === "appointments";
  const rows = request.data?.rows ?? [];
  return (
    <section className="hd-card hd-preview">
      <div className="hd-row">
        <h2>{visits ? "Appointments" : "Payment orders"}</h2>
        <Link to={"/admin/" + name}>
          View all <ArrowUpRight size={15} />
        </Link>
      </div>
      {request.error ? (
        <button onClick={request.refresh}>Could not load. Retry</button>
      ) : !request.data ? (
        <Shimmer variant="line" label="Loading…"/>
      ) : !rows.length ? (
        <p>No matching records</p>
      ) : (
        <div className="hd-scroll">
          <table>
            <thead>
              <tr>
                {(visits ? ["Doctor", "Visit date", "Status"] : ["Order", "Amount", "Status"]).map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 5).map((r, i) => (
                <tr key={i}>
                  <td title={visits ? r[3] : r[0]}>
                    {visits ? (r[6] ? "Dr. " + r.slice(6, 8).join(" ") : r[3]) : r[0]}
                  </td>
                  <td>
                    {visits
                      ? new Date(r[1] + "T12:00").toLocaleDateString("en-GB", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : money(r[2])}
                  </td>
                  <td>
                    <Badge
                      value={
                        visits
                          ? r[4]
                          : r[10]
                            ? "REVIEW"
                            : r[3] === "COMPLETED"
                              ? "REFUNDED"
                              : r[3] && r[3] !== "NOT_REQUIRED"
                                ? r[3]
                                : r[1]
                                  ? "CAPTURED"
                                  : "PENDING"
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
