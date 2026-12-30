import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600"] });
const nunito = Nunito({ variable: "--font-body", subsets: ["latin"], weight: ["400", "700", "800"] });
const serif = Source_Serif_4({ variable: "--font-scripture", subsets: ["latin"], weight: ["400", "600"] });

export const metadata: Metadata = {
  title: { default: "Ignite", template: "%s · Ignite" },
  description: "Ignite youth group, Cabramatta Baptist Church",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#6B4F3B",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-AU" className={`${fredoka.variable} ${nunito.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
