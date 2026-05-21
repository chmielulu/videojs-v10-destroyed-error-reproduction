import Link from "next/link";
import type { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "sans-serif", padding: 16 }}>
        <nav style={{ display: "flex", gap: 12, marginBottom: 16 }}>
          <Link href="/">/ (home with player)</Link>
          <Link href="/other">/other</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
