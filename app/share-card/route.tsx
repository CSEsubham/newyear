import { ImageResponse } from "next/og";
import sharp from "sharp";
import path from "node:path";

export const dynamic = "force-static";
async function illustration(file: string, width: number) {
  const png = await sharp(path.join(process.cwd(), "public", file), {
    density: 216,
  })
    .resize(width)
    .png()
    .toBuffer();
  return "data:image/png;base64," + png.toString("base64");
}
export async function GET() {
  const [bunnies, flags] = await Promise.all([
    illustration("buns.svg", 840),
    illustration("garland.svg", 310),
  ]);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#fffdf4",
        color: "#205540",
        border: "16px solid #d7ecd7",
      }}
    >
      <img
        width={290}
        height={208}
        style={{ position: "absolute", top: 0, left: 0 }}
        src={flags}
        alt=""
      />
      <img
        width={290}
        height={208}
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          transform: "scaleX(-1)",
        }}
        src={flags}
        alt=""
      />
      <div
        style={{
          display: "flex",
          fontSize: 26,
          letterSpacing: 6,
          color: "#477058",
        }}
      >
        MIDNIGHT • 2027
      </div>
      <img width={480} height={300} src={bunnies} alt="" />
      <div style={{ display: "flex", fontSize: 76, letterSpacing: -3 }}>
        A New Year’s surprise
      </div>
      <div style={{ display: "flex", fontSize: 46, color: "#c5577c" }}>
        Just for you
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
