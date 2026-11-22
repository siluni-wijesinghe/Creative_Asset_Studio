// All the tones the server accepts for descriptions
const ALL_TONES = [
  { id: "professional", label: "Professional" },
  { id: "friendly", label: "Friendly" },
  { id: "minimal", label: "Minimal" },
  { id: "premium", label: "Premium" },
  { id: "promotional", label: "Promotional" },
];

// "tones" is optional: pass a shorter list to show fewer choices
function ToneSelector({ value, onChange, disabled, tones = ALL_TONES }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[13px] text-stone-300">Tone</span>
      {tones.map((tone) => (
        <button
          key={tone.id}
          type="button"
          disabled={disabled}
          className={`cursor-pointer rounded-full border-[1.5px] px-3 py-1.5 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            value === tone.id
              ? "border-clay bg-clay/15 text-white"
              : "border-white/10 bg-white/5 text-white hover:bg-white/10"
          }`}
          onClick={() => onChange(tone.id)}
        >
          {tone.label}
        </button>
      ))}
    </div>
  );
}

export default ToneSelector;