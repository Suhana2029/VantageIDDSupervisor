export default function StatCard({ title, value, subtitle, gradientClass, onClick }) {
  return (
    <article
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(event) => {
        if (!onClick) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      className={`relative overflow-hidden rounded-2xl p-6 !text-white shadow-[0_10px_30px_rgba(123,92,240,0.14)] transition-all duration-200 hover:-translate-y-1 ${
        onClick ? "cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80" : ""
      } ${gradientClass}`}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/20 blur-xl" />
      <h3 className="relative text-sm font-medium text-white">{title}</h3>
      <p className="relative mt-2 text-4xl font-semibold leading-tight text-white">{value ?? 0}</p>
      {subtitle ? <p className="relative mt-2 text-sm text-white/90">{subtitle}</p> : null}
    </article>
  )
}
