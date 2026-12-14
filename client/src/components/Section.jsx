function Section({ title, children }) {
  return (
    <section className="mt-12 border-t border-white/10 pt-8 first-of-type:mt-0 first-of-type:border-t-0 first-of-type:pt-0">
      <h2 className="mb-6 font-display text-3xl leading-none text-white sm:text-4xl">{title}</h2>
      {children}
    </section>
  );
}

export default Section;
