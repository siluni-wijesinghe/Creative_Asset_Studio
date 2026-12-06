import { useEffect, useState } from "react";

function AiRequestPending({ active }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return undefined;
    }

    setVisible(false);
    const timer = setTimeout(() => setVisible(true), 8_000);
    return () => clearTimeout(timer);
  }, [active]);

  if (!active || !visible) {
    return null;
  }

  return (
    <p className="mt-2 font-mono text-[11px] uppercase text-stone-400" aria-live="polite">
      Still working. Gemini is busy, so this can take up to a minute.
    </p>
  );
}

export default AiRequestPending;
