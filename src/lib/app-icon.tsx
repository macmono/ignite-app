import { ImageResponse } from "next/og";

/** The Ignite app icon: a sunrise-yellow flame on brown, as a PNG of the given size. */
export function appIcon(size: number, { padded = false }: { padded?: boolean } = {}) {
  const inset = padded ? Math.round(size * 0.16) : Math.round(size * 0.1);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#6B4F3B",
          borderRadius: padded ? 0 : Math.round(size * 0.22),
        }}
      >
        <svg width={size - inset * 2} height={size - inset * 2} viewBox="0 0 24 24">
          <path
            d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z"
            fill="#F4D35E"
            stroke="#FFFBEA"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
