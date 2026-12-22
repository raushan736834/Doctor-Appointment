import companion from "./companion.svg";
import SymptomResult from "./SymptomResult";

export default function ChatMessage({ message }) {
  const { text, mine, symptom } = message;
  return (
    <div className={mine ? "hd-mine" : "hd-reply"} data-turn="">
      {!mine && <img src={companion} alt="HeyDoctor"/>}
      {symptom ? <SymptomResult result={symptom} text={text}/> : <p>{text}</p>}
    </div>
  );
}
