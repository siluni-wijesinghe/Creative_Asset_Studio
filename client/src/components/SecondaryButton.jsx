// One reusable button style. Instead of a CSS class, we make a component.
// "...props" passes along anything else (onClick, disabled, children, ...).
function SecondaryButton({ className = "", ...props }) {
  return (
    <button
      type="button"
      className={`cursor-pointer rounded-[10px] border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition-colors hover:enabled:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...props}
    />
  );
}

export default SecondaryButton;