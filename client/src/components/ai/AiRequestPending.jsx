import { useEffect, useState } from "react";

function DelayedPendingMessage() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 8_000);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <p className="mt-2 font-mono text-[11px] uppercase text-stone-400" aria-live="polite">
      Still working. Gemini is busy, so this can take up to a minute.
    </p>
  );
}

function AiRequestPending({ active }) {
  return active ? <DelayedPendingMessage /> : null;
}

export default AiRequestPending;
