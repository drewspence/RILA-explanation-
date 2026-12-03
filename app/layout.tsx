import "./globals.css";
import { ReactNode } from "react";

export const metadata = {
  icons: { icon: "/sca-logo.png" },
  title: "RILA Education | Spence, Cassidy & Associates",
  description:
    "Explore hypothetical RILA crediting terms, compare strategies, model portfolio allocations, and understand liquidity.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
