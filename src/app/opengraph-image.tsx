import { ImageResponse } from "next/og";
import { INDIA_PATH } from "@/data/india-path";
import { MAP_HEIGHT, MAP_WIDTH, onMap } from "@/lib/india";

export const alt = "LIVEWORLD: what's on across India";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const DOTS = [[19.08, 72.88], [28.61, 77.21], [12.97, 77.59], [22.57, 88.36], [13.08, 80.27], [17.39, 78.49], [15.49, 73.83]];

export default function OpenGraphImage() {
  const height = 570;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#14284c", color: "#f7fafb", alignItems: "center", justifyContent: "space-between", padding: "0 64px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1 }}>LIVEWORLD</div>
          <div style={{ fontSize: 44, marginTop: 20, color: "#ffb938" }}>What&apos;s on across India</div>
        </div>
        <svg width={(height * MAP_WIDTH) / MAP_HEIGHT} height={height} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>
          <path d={INDIA_PATH} fill="#1f3a68" stroke="#6d87b3" strokeWidth="0.08" />
          {DOTS.map(([lat, lon]) => {
            const { x, y } = onMap({ lat, lon });
            return <circle key={lat} cx={x} cy={y} r="0.55" fill="#ffb938" />;
          })}
        </svg>
      </div>
    ),
    size
  );
}
