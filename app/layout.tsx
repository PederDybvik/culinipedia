import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Culinipedia",
  description: "A culinary wiki focused on dish identity, goals, and cooking logic."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
