import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EpiIntel",
  description: "Pandemic intelligence briefing cockpit demo"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
