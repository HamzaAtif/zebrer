import { ImageResponse } from "next/og";
export const size = { width: 64, height: 64 };
export const contentType = "image/png";
export default function Icon() { return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0b0a", color: "#d0a96a", border: "5px solid #d0a96a", fontSize: 42, fontWeight: 900, fontFamily: "Arial" }}>Z</div>, size); }

