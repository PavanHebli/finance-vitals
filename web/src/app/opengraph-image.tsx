// The picture shown when the site's link is shared (LinkedIn, Slack, iMessage,
// X). Next.js turns this file into /opengraph-image (1200 x 630 PNG) and adds
// the og:image tags to every page. The numbers are a fixed example, the same
// kind the home page demo shows; nothing here is a real person's data.
import { ImageResponse } from "next/og";

export const alt = "Vitals: know what you can spend each week until payday";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BRAND = "#4f6ef7";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#f6f7fb",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        {/* Left: name and promise */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: BRAND,
                color: "white",
                fontSize: 34,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              V
            </div>
            <div style={{ fontSize: 40, fontWeight: 800, color: "#141a2e" }}>Vitals</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontSize: 60, fontWeight: 800, color: "#141a2e", lineHeight: 1.1 }}>
              Know what you can spend this week.
            </div>
            <div style={{ fontSize: 28, color: "#5b6275", lineHeight: 1.35 }}>
              A payday budget, a health score, and an AI that explains your numbers.
            </div>
          </div>

          <div style={{ fontSize: 24, color: "#5b6275" }}>myfinancevitals.app · Open source</div>
        </div>

        {/* Right: an example of the app's main card */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "flex-end" }}>
          <div
            style={{
              width: 440,
              display: "flex",
              flexDirection: "column",
              background: "white",
              borderRadius: 28,
              padding: 40,
              boxShadow: "0 20px 50px rgba(20, 26, 46, 0.12)",
              gap: 14,
            }}
          >
            <div style={{ fontSize: 24, color: "#5b6275" }}>You can spend about</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
              <div style={{ fontSize: 84, fontWeight: 800, color: BRAND }}>$412</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: "#141a2e" }}>a week</div>
            </div>
            <div style={{ fontSize: 22, color: "#5b6275" }}>until your next payday</div>
            <div style={{ height: 2, background: "#eceef4", margin: "10px 0" }} />
            <Row label="Bills this paycheck" value="$1,140" />
            <Row label="Set aside for later" value="$86" />
            <Row label="Goals" value="$150" />
          </div>
        </div>
      </div>
    ),
    size,
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#141a2e" }}>
      <div>{label}</div>
      <div style={{ fontWeight: 700 }}>{value}</div>
    </div>
  );
}
