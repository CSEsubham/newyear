import "@fontsource/nunito/latin-600.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/fraunces/latin-600-italic.css";
import "@fontsource/caveat/latin-600.css";
import "./style.css";

import type { Metadata, Viewport } from "next";
export const viewport: Viewport = {
  themeColor: "#fffdf4",
  colorScheme: "light",
};
export const metadata: Metadata = {
  title: "Our First New Year | 2027",
  description:
    "A New Year’s surprise for two, with a midnight countdown and a calendar of memories.",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    noimageindex: true,
    nosnippet: true,
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
