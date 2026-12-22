import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function VoiceInput({ onText, disabled }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const current = useRef(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(false);
  useEffect(
    () => () => {
      const active = current.current;
      current.current = null;
      active?.abort();
    },
    [],
  );
  if (!Recognition) return null;
  function toggle() {
    if (current.current) {
      current.current.stop();
      return;
    }
    setError(false);
    try {
      const speech = new Recognition();
      current.current = speech;
      speech.lang = navigator.language || "en-IN";
      speech.interimResults = false;
      speech.onresult = (e) => {
        if (current.current === speech) onText(e.results[0][0].transcript.trim());
      };
      speech.onerror = () => {
        if (current.current === speech) setError(true);
      };
      speech.onend = () => {
        if (current.current === speech) {
          current.current = null;
          setListening(false);
        }
      };
      speech.start();
      setListening(true);
    } catch {
      current.current = null;
      setError(true);
      setListening(false);
    }
  }
  return (
    <div className="hd-voice">
      <button
        type="button"
        aria-pressed={listening}
        aria-describedby="hd-voice-info"
        disabled={disabled}
        onClick={toggle}
      >
        {listening ? <Square size={16} fill="currentColor"/> : <Mic size={21}/>}
        <span className="sr-only">{listening ? "Stop listening" : "Dictate message"}</span>
      </button>{" "}
      <span id="hd-voice-info">{listening ? "Listening… Tap to stop." : "Dictate a message. Your browser may send audio to its speech provider. Review before sending."}</span>
      {error && <p role="alert">Dictation unavailable. Type your message instead.</p>}
    </div>
  );
}
