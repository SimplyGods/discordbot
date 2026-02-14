import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Discord Ticket Suite",
  description: "Professional ticketing dashboard"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
