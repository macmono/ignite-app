import type { FireLevel } from "@/lib/campfire";
import styles from "./fire.module.css";

// A campfire drawn in SVG at four sizes. Logs stay the same; the flames grow.
//   0 embers:  glowing logs, a tiny flame
//   1 small:   one low flame
//   2 steady:  a full flame and a couple of sparks
//   3 blazing: a tall flame with side flames and more sparks
// No numbers anywhere. The flicker is CSS and stops under prefers-reduced-motion.

const OUTER = "M60 20 C66 36 84 46 84 68 C84 83 73 94 60 94 C47 94 36 83 36 68 C36 54 46 46 50 34 C52 44 55 48 58 50 C58 40 57 30 60 20 Z";
const MIDDLE = "M60 40 C65 52 76 58 76 72 C76 84 69 92 60 92 C51 92 44 84 44 72 C44 62 51 56 54 48 C56 55 58 58 59 59 C59 52 59 46 60 40 Z";
const INNER = "M60 58 C64 66 70 70 70 79 C70 86 66 91 60 91 C54 91 50 86 50 79 C50 72 56 68 60 58 Z";

// The big fire only keeps the sky it needs: a small fire doesn’t sit under a tall empty space.
const LARGE_TOP = [52, 36, 16, 0] as const;

// How tall the main flame is at each size (scaled from its base at 60,94).
const FLAME_SCALE: Record<FireLevel, number> = { 0: 0.22, 1: 0.5, 2: 0.78, 3: 1 };

function Flame({ className }: { className?: string }) {
  return (
    <g className={className}>
      <path className={styles.outer} d={OUTER} />
      <path className={styles.middle} d={MIDDLE} />
      <path className={styles.inner} d={INNER} />
    </g>
  );
}

export function Fire({
  level,
  label,
  size = "small",
}: {
  level: FireLevel;
  /** Plain words for screen readers, e.g. "Your group’s fire is burning steady this week". */
  label: string;
  size?: "small" | "large";
}) {
  const s = FLAME_SCALE[level];
  return (
    <svg
      className={`${styles.fire} ${size === "large" ? styles.large : styles.small}`}
      viewBox={size === "large" ? `0 ${LARGE_TOP[level]} 120 ${120 - LARGE_TOP[level]}` : "0 0 120 120"}
      role="img"
      aria-label={label}
      data-level={level}
    >
      {/* Warm glow on the ground, brighter as the fire grows */}
      <ellipse className={styles.glow} cx="60" cy="100" rx={28 + level * 10} ry={8 + level * 2} opacity={0.35 + level * 0.15} />

      {/* Side flames when blazing */}
      {level === 3 && (
        <>
          <g transform="translate(-20 0) translate(60 94) scale(0.55) translate(-60 -94)">
            <Flame className={`${styles.flicker} ${styles.slow}`} />
          </g>
          <g transform="translate(20 0) translate(60 94) scale(0.6) translate(-60 -94)">
            <Flame className={`${styles.flicker} ${styles.late}`} />
          </g>
        </>
      )}

      {/* Main flame */}
      <g transform={`translate(60 94) scale(${s}) translate(-60 -94)`}>
        <Flame className={styles.flicker} />
      </g>

      {/* Logs */}
      <g className={styles.logs}>
        <rect x="24" y="90" width="72" height="12" rx="6" transform="rotate(-12 60 96)" />
        <rect x="24" y="90" width="72" height="12" rx="6" transform="rotate(12 60 96)" />
        <circle className={styles.ring} cx="26.5" cy="103.5" r="4" />
        <circle className={styles.ring} cx="93.5" cy="103.5" r="4" />
      </g>

      {/* Embers glowing on the logs (brightest when the flame is small) */}
      {level <= 1 && (
        <g className={styles.embers}>
          <circle cx="48" cy="94" r="2.4" />
          <circle cx="60" cy="97" r="3" />
          <circle cx="72" cy="94" r="2.4" />
          <circle cx="54" cy="99" r="1.6" />
          <circle cx="67" cy="99" r="1.6" />
        </g>
      )}

      {/* Sparks rising */}
      {level >= 2 && (
        <g className={styles.sparks}>
          <circle cx="46" cy="30" r="1.8" />
          <circle cx="76" cy="24" r="1.5" />
          {level === 3 && (
            <>
              <circle cx="34" cy="18" r="1.4" />
              <circle cx="86" cy="12" r="1.8" />
              <circle cx="62" cy="8" r="1.3" />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
