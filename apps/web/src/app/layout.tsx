import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArchLab",
  description: "Design, simulate, and learn distributed systems."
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

