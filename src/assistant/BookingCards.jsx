import { useState } from "react";
import { Link } from "react-router-dom";

const choice =
  "rounded-lg border border-teal-700 px-3 py-2 text-sm font-medium text-teal-900 hover:bg-teal-50";
const card = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm";

export function DoctorResultCard({ doctor, index, select }) {
  const name = [doctor.firstName, doctor.lastName].filter(Boolean).join(" ");
  return (
    <article className={card}>
      <div className="hd-doctor">
        <span aria-hidden="true">{[doctor.firstName, doctor.lastName].map(part => part?.[0]).join("")}</span>
        <div>
          <h3 className="font-bold">Dr. {name}</h3>
          <p>{[doctor.specialist, doctor.city].filter(Boolean).join(" · ")}</p>
        </div>
      </div>

      {doctor.consultationFee != null && <p className="mb-3">₹{doctor.consultationFee} consultation</p>}
      <div className="flex flex-wrap gap-2">
        {select && (
          <button className={choice} onClick={() => select("Doctor " + (index + 1), "Dr. " + name)}>
            Choose Dr. {name}
          </button>
        )}
        <Link
          className={choice}
          to={
            "/specialist/" +
            encodeURIComponent(doctor.specialist || "doctor") +
            "/" +
            encodeURIComponent(doctor.doctorId)
          }
        >
          View profile
        </Link>
      </div>
    </article>
  );
}

export function AppointmentSummaryCard({ summary, send }) {
  return (
    <article className={card}>
      <h3 className="font-semibold">Review your appointment</h3>
      <p>
        {summary.doctor} {summary.specialty && "· " + summary.specialty}
      </p>
      <p>
        {summary.date} · {summary.time} (clinic time)
      </p>
      {summary.fee != null && <p>Consultation fee ₹{summary.fee}</p>}
      <p className="my-2 text-sm">Confirm to hold the slot. Complete checkout to book.</p>
      <div className="flex flex-wrap gap-2">
        {["Confirm", "Change time", "Change date", "Cancel"].map((label) => (
          <button className={choice} key={label} onClick={() => send(label)}>
            {label}
          </button>
        ))}
      </div>
    </article>
  );
}

export default function BookingCards({ data, send }) {
  const [date, setDate] = useState("");
  if (!data) return null;
  if (data.booking_summary) return <AppointmentSummaryCard summary={data.booking_summary} send={send} />;
  if (Array.isArray(data.doctors) && data.doctors.length)
    return (
      <div className={data.doctors.length > 1 ? "grid gap-3 sm:grid-cols-2" : "grid gap-3"}>
        {data.doctors.map((doctor, i) => (
          <DoctorResultCard
            key={doctor.doctorId}
            doctor={doctor}
            index={i}
            select={data.selection === "doctor" ? send : null}
          />
        ))}
      </div>
    );
  if (data.selection === "date")
    return (
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (date) send(date);
        }}
      >
        <label>
          Appointment date{" "}
          <input
            className="rounded border p-2"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button disabled={!date} className={choice}>
          Show times
        </button>
      </form>
    );
  if (Array.isArray(data.available_slots))
    return (
      <fieldset className="max-h-48 overflow-auto">
        <legend className="mb-2 font-medium">{data.date && data.date + " · "}Clinic time</legend>
        <div className="flex flex-wrap gap-2">
          {data.available_slots.map((slot) => (
            <button className={choice} key={slot} onClick={() => send(slot)}>
              {slot}
            </button>
          ))}
        </div>
      </fieldset>
    );
  return null;
}
