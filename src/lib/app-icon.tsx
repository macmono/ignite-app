import { ImageResponse } from "next/og";
import { IgniteMark } from "@/components/ignite-mark";

const BROWN = "#6B4F3B";

/** The Ignite app icon as a PNG of the given size. `padded` leaves the safe margin Android and iOS crop into. */
export function appIcon(size: number, { padded = false }: { padded?: boolean } = {}) {
  const mark = padded ? Math.round(size * 0.72) : size;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: BROWN,
          borderRadius: padded ? 0 : Math.round(size * 0.22),
        }}
      >
        <IgniteMark size={mark} />
      </div>
    ),
    { width: size, height: size },
  );
}
