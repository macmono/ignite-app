const BROWN = "#6B4F3B";

/**
 * The Ignite mark (concept C5, chosen 1 Jan): a cream cross with a flame where the arms meet,
 * "faith catching fire". Drawn in a 100 x 100 box; the background is left to the caller.
 */
export function IgniteMark({ size, outline = BROWN }: { size: number; outline?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <rect x="42" y="12" width="16" height="78" rx="5" fill="#FFFBEA" />
      <rect x="19" y="31" width="62" height="16" rx="5" fill="#FFFBEA" />
      <path
        d="M50 64c8 0 13-5 13-12 0-8-5-11-8-19-3 3-5 6-5 10-2-2-3-3-3-6-4 4-10 9-10 15 0 7 5 12 13 12z"
        fill="#F4D35E"
        stroke={outline}
        strokeWidth="3"
      />
      <path d="M50 64c4 0 6-2 6-6 0-3-2-5-3-9-2 2-3 3-3 6-1-1-2-2-2-3-2 2-4 4-4 6 0 4 3 6 6 6z" fill="#E9772E" />
    </svg>
  );
}
