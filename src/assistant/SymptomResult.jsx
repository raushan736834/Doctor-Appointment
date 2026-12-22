import { Activity, TriangleAlert, Stethoscope } from "lucide-react";

const labels = new Map([
  ["EMERGENCY", "Emergency"],
  ["URGENT", "Urgent assessment"],
  ["UNCERTAIN", "Urgency unclear"],
  ["ROUTINE", "Routine care"],
]);

// Only present the agent's assessment. Never infer clinical urgency from prose.
export function symptomResult(data) {
  const urgency = data?.urgency;
  if (!labels.has(urgency)) return null;
  const clean = value => typeof value === "string" ? value.trim() : "";
  return {
    urgency,
    advice: clean(data.advice),
    specialty: clean(data.recommended_specialty) || clean(data.recommendedSpecialty),
    disclaimer: clean(data.disclaimer),
  };
}

export default function SymptomResult({ result, text }) {
  const { urgency, advice, specialty, disclaimer } = result;
  const emergency = urgency === "EMERGENCY";
  const Icon = emergency ? TriangleAlert : Activity;
  return (
    <article className="hd-triage" data-urgency={urgency} aria-label="Symptom guidance" role={emergency ? "alert" : undefined}>
      <h3><Icon size={20}/>{labels.get(urgency)}</h3>
      {emergency && <strong>Call local emergency services now or go to the nearest emergency department. Do not wait for a chat reply.</strong>}
      <div className="hd-advice">{advice || text}</div>
      {specialty && <div className="hd-specialty"><Stethoscope size={17}/> {specialty}</div>}
      <small>{disclaimer || "This guidance cannot replace a medical assessment."}</small>
    </article>
  );
}
