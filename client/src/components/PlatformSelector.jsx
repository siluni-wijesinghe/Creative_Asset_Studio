import Section from "./Section";

// Shows one card per platform. It doesn't own any state:
// App tells it what's selected, and it tells App when something is clicked.
function PlatformSelector({ presets, selectedIds, onToggle }) {
  return (
    <Section title="Choose where it goes">
      <div className="divide-y divide-white/10 border-y border-white/10">
        {presets.map((preset) => {
          const isSelected = selectedIds.includes(preset.id);

          return (
            <label
              key={preset.id}
              className="flex cursor-pointer items-center gap-4 py-3 hover:bg-white/[0.03] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-clay"
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={isSelected}
                onChange={() => onToggle(preset.id)}
              />

              <div className="flex h-12 w-16 shrink-0 items-center justify-center">
                <div
                  className={`h-full max-h-full max-w-full rounded-sm ${
                    isSelected ? "bg-clay" : "bg-white/10"
                  }`}
                  style={{ aspectRatio: `${preset.width} / ${preset.height}` }}
                />
              </div>

              <div>
                <p className="font-semibold text-white">{preset.name}</p>
                <p className="text-[13px] text-stone-400">
                  {preset.width} × {preset.height} · {preset.ratio} · {preset.format}
                </p>
              </div>

              <span
                className={`ml-auto flex size-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                  isSelected
                    ? "border-clay bg-clay text-white"
                    : "border-white/30 bg-transparent text-transparent"
                }`}
              >
                ✓
              </span>
            </label>
          );
        })}
      </div>
    </Section>
  );
}

export default PlatformSelector;