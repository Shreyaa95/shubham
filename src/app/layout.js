import { Chakra_Petch, Orbitron, Rajdhani } from "next/font/google";
import { siteData } from "@/data";
import { MotionProvider } from "@/components/MotionPrimitives";
import { GameProvider } from "@/components/GameContext";
import "./globals.css";

const chakraPetch = Chakra_Petch({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-chakra",
  display: "swap",
});

const orbitron = Orbitron({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-orbitron",
  display: "swap",
});

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-rajdhani",
  display: "swap",
});

export const metadata = {
  title: `${siteData.name} — ${siteData.roleBadge} // Tactical Portfolio`,
  description: `${siteData.tagline}. ${siteData.hero.subtitle}`,
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${chakraPetch.variable} ${orbitron.variable} ${rajdhani.variable} antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-[#05060f] text-[#eaf6ff] selection:bg-[#7a3cff] selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:bg-[#19f0ff] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#05060f]"
        >
          Skip to content
        </a>
        <MotionProvider>
          <GameProvider>{children}</GameProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
