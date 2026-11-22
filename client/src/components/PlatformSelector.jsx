import CardShell from "./CardShell";

// Shows one card per platform. It doesn't own any state:
// App tells it what's selected, and it tells App when something is clicked.
function PlatformSelector({ presets, selectedIds, onToggle }) {
  return (
    <CardShell step="04" label="Platforms" title="Choose where it goes" accent="clay">
      {/* 1 column on small screens, 2 columns from the "sm" breakpoint up */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {presets.map((preset) => {
          const isSelected = selectedIds.includes(preset.id);

          // Two looks for the card: selected (dark ring) or not (light border)
          const cardColors = isSelected
            ? "border-clay bg-clay/15 text-white"
            : "border-white/10 bg-white/5 text-white hover:bg-white/10";

          return (
            // A <label> wraps a hidden checkbox, so clicking anywhere on the
            // card toggles it (and it works with a keyboard too).
            <label
              key={preset.id}
              className={`relative flex cursor-pointer flex-col gap-4 rounded-2xl border-[1.5px] p-4 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-clay ${cardColors}`}
            >
              {/* "sr-only" hides the checkbox visually but keeps it usable */}
              <input
                type="checkbox"
                className="sr-only"
                checked={isSelected}
                onChange={() => onToggle(preset.id)}
              />

              {/* A small box with the same shape as the output image */}
              <div className="flex h-16 items-center justify-center">
                <div
                  className={`h-full max-h-full max-w-full rounded-sm ${
                    isSelected ? "bg-clay" : "bg-white/10"
                  }`}
                  style={{ aspectRatio: `${preset.width} / ${preset.height}` }}
                />
              </div>

              <div>
                <p className="mb-1 font-semibold text-white">{preset.name}</p>
                <p className="text-[13px] text-stone-400">
                  {preset.width} × {preset.height}
                </p>
                <p className="text-[13px] text-stone-400">
                  {preset.ratio} · {preset.format}
                </p>
              </div>

              <span className="absolute right-3 top-2.5 text-sm font-bold">
                {isSelected ? "✓" : ""}
              </span>
            </label>
          );
        })}
      </div>
    </CardShell>
  );
}

export default PlatformSelector;