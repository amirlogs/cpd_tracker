import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  const brandColor = process.env.NEXT_PUBLIC_BRAND_COLOR || "#0F766E";
  const letter = (process.env.NEXT_PUBLIC_BOOTCAMP_NAME || "B")
    .trim()
    .charAt(0)
    .toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: brandColor,
          borderRadius: "7px",
          color: "#FFFFFF",
          fontSize: 18,
          fontWeight: 600,
          fontFamily: "sans-serif",
        }}
      >
        {letter}
      </div>
    ),
    { ...size }
  );
}
