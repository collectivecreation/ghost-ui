import * as React from "react";
import { Mic, Square, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Composer, ComposerAction, ComposerInput, ComposerSubmit, ComposerToolbar } from "@/components/ui/composer";
import { Message, MessageBody } from "@/components/ui/message";
import "./voice-compositions.css";

// Optional browser integration, kept in this example. The neutral components do not depend on it.
interface RecognitionResult { isFinal: boolean; 0: { transcript: string }; }
interface Recognition extends EventTarget {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((event: { resultIndex: number; results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onstart: (() => void) | null; onend: (() => void) | null; start(): void; stop(): void; abort(): void;
}
type RecognitionConstructor = new () => Recognition;

export function DictationExample() {
  const [draft, setDraft] = React.useState("");
  const [partial, setPartial] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "starting" | "listening" | "stopping">("idle");
  const busy = status !== "idle";
  const [error, setError] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<string[]>([]);
  const recognition = React.useRef<Recognition | null>(null);
  const before = React.useRef("");
  const cancel = () => {
    const active = recognition.current; recognition.current = null;
    active?.abort(); setDraft(before.current); setPartial(""); setStatus("idle");
  };
  React.useEffect(() => () => { const active = recognition.current; recognition.current = null; active?.abort(); }, []);
  const start = () => {
    if (recognition.current) return;
    const browser = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
    const Constructor = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Constructor) { setError("Dictation is unavailable in this browser. You can still type."); return; }
    before.current = draft; setError(null);
    const active = new Constructor(); recognition.current = active;
    let receivedText = false;
    active.continuous = true; active.interimResults = true; active.lang = document.documentElement.lang || "en-US";
    active.onstart = () => { if (recognition.current === active) setStatus("listening"); };
    active.onresult = event => {
      if (recognition.current !== active) return;
      let final = "", interim = "";
      for (let index = 0; index < event.results.length; index++) {
        const result = event.results[index];
        if (result.isFinal) final += result[0].transcript; else interim += result[0].transcript;
      }
      setDraft([before.current.trimEnd(), final.trim()].filter(Boolean).join(" "));
      receivedText = final.trim().length > 0;
      setPartial(interim);
    };
    active.onerror = event => {
      if (recognition.current !== active) return;
      recognition.current = null; active.abort(); setStatus("idle"); setPartial("");
      const reasons: Record<string, string> = {
        "not-allowed": "Microphone access was denied. Allow access or type your message.",
        "service-not-allowed": "This browser cannot use its speech service. Open this page in Chrome or type your message.",
        "network": "Cannot connect to the browser’s speech service. Check your connection or try Chrome. Your text is kept.",
        "audio-capture": "No microphone is available. Check your microphone or type your message.",
        "no-speech": "No speech was detected. Try again. Your text is kept.",
        "language-not-supported": "The speech service does not support this language. You can still type.",
      };
      setError(reasons[event.error] ?? `Dictation failed (${event.error}). Your text is kept.`);
    };
    active.onend = () => {
      if (recognition.current !== active) return;
      recognition.current = null; setStatus("idle"); setPartial("");
      if (!receivedText) setError("No speech text was received. Try again. Your text is kept.");
    };
    setStatus("starting");
    try { active.start(); } catch { recognition.current = null; setStatus("idle"); setError("Dictation could not start. You can still type."); }
  };
  const activity = status === "starting" ? "Starting dictation…" : status === "stopping" ? "Finishing dictation…" : "Listening…";
  const displayedDraft = busy ? [draft.trimEnd(), partial.trim()].filter(Boolean).join(" ") : draft;
  return <div className="voice-composition voice-composition--composer">
    {messages.map((text, index) => <Message key={index} actor="user"><MessageBody>{text}</MessageBody></Message>)}
    <Composer label="Message" value={displayedDraft} onValueChange={setDraft} readOnly={busy}
      onSubmit={submission => setMessages(items => [...items, submission.text])}>
      <ComposerInput placeholder={busy ? activity : "Ask anything…"} />
      {busy && <span className="ui-sr-only" role="status">{activity}</span>}
      <ComposerToolbar>
        <ComposerToolbar.End>
        {busy ? <>{status !== "starting" && <Button type="button" variant="ghost" leadingIcon={<Square />} disabled={status === "stopping"} onClick={() => { setStatus("stopping"); recognition.current?.stop(); }}>Finish dictation</Button>}<IconButton type="button" aria-label="Cancel dictation" icon={<X />} variant="ghost" size="icon" className="ui-composer-action" onClick={cancel} /></> : <ComposerAction aria-label="Dictate message" icon={<Mic />} onClick={start} />}
        <ComposerSubmit disabled={busy} />
        </ComposerToolbar.End>
      </ComposerToolbar>
    </Composer>
    {error && <p className="voice-composition__draft" role="alert">{error}</p>}
  </div>;
}
export default DictationExample;
