import "./globals.css";
import "./edition.css";
import { ReactNode } from "react";

export const metadata = {
  title: "RILA Education",
  description:
    "Explore hypothetical RILA strategies, build allocations, and compare annual and multi-year crediting across market cycles.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
