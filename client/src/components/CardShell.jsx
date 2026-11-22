const ACCENTS = {
  cobalt: { dark: "#17408f", light: "#2a62c2", pale: "#5a90ea", text: "text-blue-300" },
  sage: { dark: "#2f4d3a", light: "#3a5a45", pale: "#a9b8a0", text: "text-[#a9b8a0]" },
  clay: { dark: "#c24e0c", light: "#f26a1b", pale: "#f78a3c", text: "text-orange-300" },
  cream: { dark: "#dcc9aa", light: "#f5eada", pale: "#fbf5ea", text: "text-[#f5eada]" },
};

// One studio section: grain, hairline header, big serif title, faceted corner.
function CardShell({ step, label, title, accent = "cobalt", children }) {
  const a = ACCENTS[accent];
  return (
    <section className="grain relative mt-6 overflow-hidden rounded-3xl border border-white/10 bg-[#141416] p-6 sm:p-8">
      {/* Faceted corner: flat polygons, two tones, like the hero art */}
      <svg
        className="pointer-events-none absolute right-0 top-0 h-28 w-28 sm:h-36 sm:w-36"
        viewBox="0 0 160 160"
        aria-hidden="true"
      >
        <polygon points="160,0 50,0 160,110" fill={a.dark} />
        <polygon points="160,0 105,0 160,55" fill={a.light} />
        <polygon points="160,110 160,160 118,134" fill={a.dark} opacity="0.6" />
        <polygon points="50,0 105,0 78,26" fill={a.pale} opacity="0.5" />
      </svg>

      <header className="relative z-10 mb-6 border-b border-white/10 pb-5">
        <p className={`font-mono text-[11px] uppercase tracking-widest ${a.text}`}>
          {step} · {label}
        </p>
        <h2 className="mt-2 max-w-[75%] font-display text-3xl leading-none text-white sm:text-4xl">
          {title}
        </h2>
      </header>

      <div className="relative z-10">{children}</div>
    </section>
  );
}

export default CardShell;