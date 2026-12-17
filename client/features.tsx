import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
const languages: Record<string, string> = {
  English: "en-IN",
  Hindi: "hi-IN",
  Tamil: "ta-IN",
  Telugu: "te-IN",
  Spanish: "es-ES",
  French: "fr-FR",
  German: "de-DE",
  Arabic: "ar-SA",
};
export function Language({
  value,
  change,
}: {
  value: string;
  change: (s: string) => void;
}) {
  return (
    <label>
      Response language
      <select value={value} onChange={(e) => change(e.target.value)}>
        {Object.keys(languages).map((l) => (
          <option key={l}>{l}</option>
        ))}
      </select>
    </label>
  );
}
export function Dictate({
  language,
  append,
}: {
  language: string;
  append: (s: string) => void;
}) {
  const [active, set] = useState(false),
    [error, warn] = useState("");
  const ref = useRef<any>(null);
  useEffect(
    () => () => {
      if (ref.current) {
        ref.current.onresult = null;
        ref.current.abort();
      }
    },
    [],
  );
  function start() {
    if (active) {
      ref.current.stop();
      return;
    }
    const Recognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!Recognition)
      return warn(
        "Use a browser with speech recognition or your keyboard microphone.",
      );
    const r = (ref.current = new Recognition());
    r.lang = languages[language];
    r.onresult = (event: any) => append(event.results[0][0].transcript);
    r.onend = () => set(false);
    r.onerror = () =>
      warn(
        "Speech unavailable. Check microphone permission and browser support.",
      );
    warn("");
    try {
      r.start();
      set(true);
    } catch {
      warn("Unable to start dictation.");
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={start}
        title="Your browser may send audio to its speech provider"
      >
        {active ? <Square /> : <Mic />}
        {active ? "Stop listening" : "Dictate"}
      </button>
      {error && <p role="status">{error}</p>}
    </>
  );
}
export function Exports({ value }: { value: string }) {
  const [error, warn] = useState("");
  async function download(format: string) {
    warn("");
    try {
      if (format === "PDF") {
        const area = document.createElement("section");
        area.id = "printout";
        area.dir = "auto";
        area.textContent = value;
        document.body.append(area);
        try {
          window.print();
        } finally {
          area.remove();
        }
        return;
      }
      let blob: Blob;
      if (format === "DOCX") {
        const { Document, Packer, Paragraph } = await import("docx");
        blob = await Packer.toBlob(
          new Document({
            sections: [
              {
                children: value.split("\n").map((text) => new Paragraph(text)),
              },
            ],
          }),
        );
      } else blob = new Blob([value], { type: "text/markdown;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "CreatorFlow." + format.toLowerCase();
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      warn("Export failed. Try copying the text.");
    }
  }
  return (
    <div className="actions">
      {["MD", "DOCX", "PDF"].map((f) => (
        <button key={f} onClick={() => download(f)}>
          {f === "PDF" ? "Print / Save PDF" : f}
        </button>
      ))}
      {error && <span>{error}</span>}
    </div>
  );
}
export const starters = [
  [
    "Suggest five beginner guides to [topic] for [audience]. Include one practical takeaway per idea.",
    "Explore common myths around [topic] with examples and supporting evidence.",
  ],
  [
    "Share a lesson from [project]. Open with [challenge], explain [decision], and end with a question.",
    "Announce [milestone], thank [team] and explain what changes for customers.",
  ],
  [
    "Introduce [product] to [audience]. Explain how [feature] helps with [problem]. End with [action].",
    "Write a short store listing for [product]. Include [materials], [dimensions] and [benefit].",
  ],
  [
    "Follow up with [name] about [topic]. Confirm [next steps] by [date].",
    "Invite [recipient] to [event] on [date]. Include [location] and RSVP instructions.",
  ],
];
