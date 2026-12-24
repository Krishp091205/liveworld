import { ImageResponse } from "next/og";
import { nightPath } from "@/lib/sun";

export const alt = "LIVEWORLD: what's on tonight, city by city";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const night = nightPath(Date.UTC(2026, 11, 24, 20));
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#a9c4d4", position: "relative" }}>
        <svg width="1200" height="630" viewBox="0 6 360 142" preserveAspectRatio="none" style={{ position: "absolute", top: 0, left: 0 }}>
          <path d={night} fill="#14284c" />
          <circle cx="182" cy="41" r="3" fill="#ffb938" /><circle cx="205" cy="30" r="3" fill="#ffb938" />
          <circle cx="257" cy="61" r="3" fill="#ffb938" /><circle cx="258" cy="77" r="3" fill="#ffb938" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 64, bottom: 56, background: "#ffb938", color: "#0f1f3a", padding: "28px 36px" }}>
          <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1 }}>LIVEWORLD</div>
          <div style={{ fontSize: 40, marginTop: 12 }}>What&apos;s on tonight, city by city</div>
        </div>
      </div>
    ),
    size
  );
}
