import type { Metadata } from "next";
import { Providers } from "@/components/context";
import "./globals.css";
export const metadata: Metadata = {
  title: "TRUST RADAR · SYINNOVATION",
  description: "SYINNOVATION private strategic intelligence workspace",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" data-theme="dark" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
