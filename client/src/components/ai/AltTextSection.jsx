import { useState } from "react";
import ContentCard from "./ContentCard";
import SecondaryButton from "../SecondaryButton";
import AiRequestPending from "./AiRequestPending";
import { generateAltText } from "../../utils/aiApi";

// "item" and "setItem" now come from App (through AiAssistant)
function AltTextSection({ analysis, item, setItem }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");

    try {
      const result = await generateAltText({ analysis, previous: item?.text });
      setItem({ text: result.text, warnings: result.warnings, status: "draft" });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 text-stone-300">
      <h3 className="mb-1 text-sm font-semibold text-white">Alt text</h3>
      <p className="mb-3 text-[13px] text-stone-300">
        A short description of what the photo shows, for screen readers and search engines.
      </p>

      {!item && (
        <>
          <SecondaryButton className="w-full py-3" onClick={run} disabled={busy}>
            {busy ? "Writing..." : "Write alt text"}
          </SecondaryButton>
          <AiRequestPending active={busy} />
        </>
      )}

      {error && (
        <p className="mt-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      )}

      {item && (
        <ContentCard
          title="Alt text"
          rows={2}
          item={item}
          onChange={setItem}
          onRegenerate={run}
          isBusy={busy}
          disabled={busy}
        />
      )}
    </div>
  );
}

export default AltTextSection;