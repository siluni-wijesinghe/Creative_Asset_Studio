// The "Start" button scrolls down to the app (the <main> with id="studio")
function scrollToStudio() {
  document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
}

// The top of the black page. The layers, from back to front:
//   guide lines and the big title  →  the illustration  →  nav and labels
function Hero({ onOpenProjects }) {
  return (
   <section className="relative mx-auto aspect-[5/3] w-full max-w-[1200px] sm:aspect-[3/1]">
      {/* Thin vertical guide lines */}
      <div className="pointer-events-none absolute inset-y-0 left-[8%] z-0 w-px bg-white/10" />
      <div className="pointer-events-none absolute inset-y-0 left-[92%] z-0 w-px bg-white/10" />

      {/* The big title sits behind the illustration. It is still the page's real
          heading: on a phone it is hidden visually but kept for screen readers. */}
      <h1 className="pointer-events-none absolute inset-x-0 top-[17%] z-0 select-none text-center font-display text-[clamp(44px,9.5vw,128px)] leading-[0.88] text-white/90 blur-[0.6px] max-sm:sr-only">
        Creative
        <br />
        Asset Studio
      </h1>

      {/* Top bar */}
      <nav className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-4 text-white sm:px-8 sm:py-5">
        <span className="font-display text-xl">Creative Asset Studio</span>
        <span className="hidden font-mono text-[11px] uppercase tracking-widest text-white/70 sm:block">
          One photo · Every platform
        </span>
        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={onOpenProjects}
            className="cursor-pointer rounded-full border border-white/30 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-white/10"
          >
            Projects
          </button>
          <button
            type="button"
            onClick={scrollToStudio}
            className="cursor-pointer rounded-full bg-white px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-900 transition-colors hover:bg-stone-200"
          >
            Start
          </button>
        </div>
      </nav>

      {/* Short statements in the corners (wide screens only) */}
      <p className="absolute left-[5%] top-[34%] z-20 hidden w-56 font-mono text-[11px] uppercase leading-snug tracking-wide text-white/80 lg:block">
        One product photo in. Every platform size out: cropped, named and ready to post.
      </p>
      <p className="absolute right-[5%] top-[34%] z-20 hidden w-56 font-mono text-[11px] uppercase leading-snug tracking-wide text-white/80 lg:block">
        The mechanical work is plain code. The words are AI, and you approve every line.
      </p>
    </section>
  );
}

export default Hero;