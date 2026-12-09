/**
 * Pac-style loader: a brand-lime chomper eating a stream of fat droplets,
 * with little flames rising off it as the calories burn.
 * Animations live in globals.css (`.pac-*`) and stop under reduced motion.
 */
export function PacmanLoader({ label = "Burning fat…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center gap-4"
    >
      <div className="pac-stage" aria-hidden>
        <div className="pac-track">
          <div className="pac-track-inner">
            {Array.from({ length: 3 }, (_, i) => (
              <span key={i} className="pac-fat" style={{ left: 16 + i * 32 }} />
            ))}
          </div>
        </div>

        <div className="pac-body">
          <span className="pac-jaw pac-jaw-top" />
          <span className="pac-jaw pac-jaw-bottom" />
          <span className="pac-eye" />
        </div>

        {[0, 1, 2].map((i) => (
          <span key={i} className="pac-flame" style={{ animationDelay: `${i * 0.5}s`, left: 22 + i * 8 }} />
        ))}
      </div>
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}
