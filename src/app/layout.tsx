import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Unbounded } from "next/font/google";
import "./globals.css";

const display = Unbounded({ variable: "--f-display", subsets: ["latin"], weight: ["500", "800"] });
const text = Inter({ variable: "--f-text", subsets: ["latin"], weight: ["400", "500", "700"] });
const mono = JetBrains_Mono({ variable: "--f-mono", subsets: ["latin"], weight: ["500"] });

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Year in Git-a-Life 2026: your year on GitHub, roasted with love", template: "%s · Year in Git-a-Life 2026" },
  description: "Type any GitHub username. Get your 2026 as a developer: archetype, titles, AI co-author %, code twin and Instagram-ready cards. No login.",
  openGraph: { siteName: "Year in Git-a-Life", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0E0E10", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
