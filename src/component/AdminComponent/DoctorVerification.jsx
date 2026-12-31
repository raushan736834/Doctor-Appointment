import Shimmer from "../Shimmer/Shimmer";
import { useEffect, useState } from "react";
import { useApiService } from "../../hooks/useAuthWithAxios";

const root = "/admin/verifications";
const tabs = { PENDING: "Pending", COMPLETE: "Approved", REJECTED: "Rejected" };
const button = "rounded-lg px-4 py-2 font-medium disabled:opacity-40 ";
function Fields({ title, fields }) {
  return (
    <section className="py-4 border-b">
      <h3 className="font-semibold mb-3">{title}</h3>
      <dl className="grid sm:grid-cols-2 gap-3">
        {Object.entries(fields).map(([key, value]) => (
          <div key={key}>
            <dt className="text-xs text-gray-500">{key}</dt>
            <dd className="break-words">{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Application({ id, done }) {
  const api = useApiService();
  const [item, setItem] = useState(null);
  const [error, setError] = useState("");
  const [choice, setChoice] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    api
      .get(root + "/" + encodeURIComponent(id))
      .then(({ data }) => {
        if (current) setItem(data);
      })
      .catch(() => {
        if (current) setError("Could not load this application. Refresh and try again.");
      });
    return () => {
      current = false;
    };
  }, [api, id]);
  const canReview = item?.status === "PENDING" && typeof item.reviewId === "string" && item.reviewId.trim() !== "";
  async function decide() {
    if (busy || !canReview) return;
    setBusy(true);
    setError("");
    try {
      const response = await api.put(root + "/" + encodeURIComponent(id), {
        reviewId: item.reviewId,
        decision: choice,
        reason: choice === "REJECT" ? reason.trim() : null,
      });
      if (!response.success) throw new Error();
      done(choice === "APPROVE" ? "Application approved" : "Application rejected");
    } catch (e) {
      setError(
        e.status === 400 || e.status === 401
          ? "Decision not saved. Refresh and reopen the application before trying again."
          : e.status === 409
          ? "This review has changed. Refresh before continuing."
          : e.status === 422
            ? "Required application information or documents are missing."
            : "Could not save this decision. Refresh to confirm its status.",
      );
      setBusy(false);
    }
  }
  if (!item) return error ? <p role="alert">{error}</p> : <Shimmer variant="profile" label="Loading application…"/>;
  const {
    personalInfo: p,
    professionalInfo: q = {},
    clinicInfos: c = {},
    education,
    documents,
  } = item.profile;
  const name = [p.firstName, p.lastName].join(" ");
  return (
    <article className="min-w-0 bg-white rounded-2xl p-6 shadow-sm">
      <h2 className="text-xl font-bold">{name}</h2>
      <p className="text-indigo-700">{tabs[item.status]}</p>
      <Fields
        title="Personal details"
        fields={{
          Email: p.email,
          Phone: p.phone,
          Gender: p.gender,
          "Date of birth": p.dob,
          Address: [p.address, p.city, p.state, p.pincode].filter(Boolean).join(", "),
        }}
      />
      <Fields
        title="Professional details"
        fields={{
          Specialization: q?.specialization,
          License: q?.medicalLicenseNumber,
          Council: q?.medicalCouncil,
          Experience: q?.yearOfExp,
          Hospital: q?.currentHospital,
          Qualifications: education
            ?.map((e) => [e.degreeName, e.schoolName, e.completionYear].join(" · "))
            .join(", "),
        }}
      />
      <Fields
        title="Clinic"
        fields={{
          Name: c?.clinicName,
          Address: [c?.clinicAddress, c?.clinicCity, c?.clinicState].filter(Boolean).join(", "),
          Hours: c?.operatingHours
            ?.filter((h) => !h.isClosedToday)
            .map((h) => h.days + " " + h.open + "–" + h.close)
            .join(", "),
        }}
      />
      <h3 className="mt-4 font-semibold">Submitted documents</h3>
      {documents?.length ? (
        documents.map((doc, i) => (
          <a
            key={i}
            className="block text-indigo-700 underline py-2"
            download={doc.fileName}
            href={"data:application/octet-stream;base64," + doc.fileData}
          >
            {doc.fileName}
          </a>
        ))
      ) : (
        <p>No documents submitted</p>
      )}
      {item.reviewedBy && (
        <p>
          Reviewed by {item.reviewedBy} · {new Date(item.reviewedAt).toLocaleString()}
        </p>
      )}
      {item.reason && <p>Rejection reason — {item.reason}</p>}
      {item.status === "PENDING" && !canReview && (
        <p role="alert">Missing review ID. Refresh and reopen this application. If the ID is still missing, ask the database administrator to run the review ID repair.</p>
      )}
      {canReview && (
        <div className="flex gap-3 mt-6">
          <button className={button + "bg-red-50 text-red-700"} onClick={() => setChoice("REJECT")}>
            Reject application
          </button>
          <button className={button + "bg-emerald-700 text-white"} onClick={() => setChoice("APPROVE")}>
            Approve doctor
          </button>
        </div>
      )}
      {choice && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl p-6 space-y-4 max-w-md">
            <h3 className="font-bold">
              {choice === "REJECT" ? "Reject" : "Approve"} {name}?
            </h3>
            {choice === "REJECT" && (
              <textarea
                className="border rounded-lg w-full p-3"
                aria-label="Rejection reason"
                placeholder="Explain what the doctor needs to correct"
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            )}
            {error && <p role="alert">{error}</p>}
            <button
              disabled={busy}
              className={button}
              onClick={() => {
                setChoice("");
                setError("");
              }}
            >
              Cancel
            </button>
            <button
              className={button + "bg-indigo-700 text-white"}
              disabled={busy || (choice === "REJECT" && !reason.trim())}
              onClick={decide}
            >
              Confirm decision
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function DoctorVerification() {
  const api = useApiService();
  const [status, tab] = useState("PENDING");
  const [page, move] = useState(0);
  const [result, setResult] = useState(null);
  const [selected, select] = useState(null);
  const [version, reload] = useState(0);
  const [notice, setNotice] = useState("");
  const [search, filter] = useState("");
  function refresh(message = "") {
    setNotice(message);
    select(null);
    setResult(null);

    reload((v) => v + 1);
  }
  useEffect(() => {
    let current = true;
    api
      .get(root, { status, page, ...(search.trim() ? { q: search.trim() } : {}) })
      .then(({ data }) => {
        if (!current) return;
        if (!data.content.length && page > 0) move(page - 1);
        else setResult(data);
      })
      .catch(() => {
        if (current) setResult({ failed: true });
      });
    return () => {
      current = false;
    };
  }, [status, page, version, api, search]);
  const rows = result?.content;
  return (
    <main className="space-y-5">
      <h2 className="text-xl font-bold">Doctor applications</h2>
      <nav className="flex gap-2 flex-wrap">
        {Object.entries(tabs).map(([key, label]) => (
          <button
            key={key}
            aria-pressed={key === status}
            className={button + "bg-white aria-pressed:bg-indigo-700 aria-pressed:text-white"}
            onClick={() => {
              tab(key);
              move(0);
              refresh();
            }}
          >
            {label}
          </button>
        ))}
        <button className={button} onClick={() => refresh()}>
          Refresh
        </button>
      </nav>
      {notice && <p role="status">{notice}</p>}
      {!result ? (
        <Shimmer variant="table" label="Loading applications…"/>
      ) : result.failed ? (
        <p role="alert">Could not load applications. Please refresh.</p>
      ) : (
        <div className="grid lg:grid-cols-[19rem_1fr] gap-5">
          <aside className="rounded-2xl bg-white shadow-sm p-4 space-y-3 self-start">
            <strong>
              {result.total} {tabs[status].toLowerCase()}
            </strong>
            <input
              className="w-full border rounded-lg p-2"
              placeholder="Search applications"
              value={search}
              onChange={(e) => {
                move(0);
                select(null);
                filter(e.target.value);
              }}
            />
            {!rows.length && <p>No matching applications</p>}
            {rows.map((d) => (
              <button
                key={d.doctorId}
                className={button + "block w-full text-left aria-pressed:bg-indigo-50"}
                aria-pressed={selected === d.doctorId}
                onClick={() => select(d.doctorId)}
              >
                {d.firstName} {d.lastName}
                <small className="block text-gray-500">{d.doctorId}</small>
              </button>
            ))}
            {result.pages > 1 && (
              <div>
                <button
                  disabled={!page}
                  onClick={() => {
                    move(page - 1);
                    refresh();
                  }}
                >
                  Previous
                </button>{" "}
                {page + 1}/{result.pages}{" "}
                <button
                  disabled={page + 1 >= result.pages}
                  onClick={() => {
                    move(page + 1);
                    refresh();
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </aside>
          {selected ? (
            <Application key={selected} id={selected} done={refresh} />
          ) : (
            <p>Select an application to review its details and documents.</p>
          )}
        </div>
      )}
    </main>
  );
}
