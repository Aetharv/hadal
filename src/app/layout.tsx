import type { Metadata } from "next";
import { JetBrains_Mono, Syne } from "next/font/google";
import "./globals.css";
import { RouteTransitionProvider } from "@/components/providers/RouteTransitionProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { ExpeditionPreloader } from "@/components/engine/ExpeditionPreloader";
import { VantaOceanBackground } from "@/components/engine/VantaOceanBackground";
import { SceneStage } from "@/components/engine/SceneStage";
import { SubmersibleEffects } from "@/components/engine/SubmersibleEffects";
import { CockpitHud } from "@/components/hud/CockpitHud";

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HADAL // 10,984 — Mariana Trench Bathymetric Expedition",
    template: "%s — HADAL // 10,984",
  },
  description:
    "Interactive deep-sea expedition and bathymetric archive descending 10,984 meters into the Challenger Deep with WebGL canyon topography, specimen vault, and HADAL-IV engineering bay.",
  keywords: [
    "Mariana Trench",
    "Challenger Deep",
    "Bathymetry",
    "Deep Sea Exploration",
    "HADAL-IV",
    "WebGL",
  ],
  openGraph: {
    title: "HADAL // 10,984 — Mariana Trench Bathymetric Expedition",
    description:
      "Descend 10,984 meters through five oceanic strata to the Challenger Deep floor. Interactive 3D bathymetric sonar, specimen vault, and DSV engineering bay.",
    type: "website",
    siteName: "HADAL // 10,984",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "HADAL // 10,984 — Mariana Trench Bathymetric Expedition",
    description:
      "Interactive deep-sea expedition descending 10,984 meters into the Challenger Deep.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${syne.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased bg-[#010308] text-[#e6f4f8]">
        <RouteTransitionProvider>
          <SmoothScrollProvider>
            <ExpeditionPreloader />
            <VantaOceanBackground />
            <SceneStage />
            <SubmersibleEffects />
            <CockpitHud />
            <main className="relative z-10 md:pr-24 lg:pr-28">{children}</main>
          </SmoothScrollProvider>
        </RouteTransitionProvider>
      </body>
    </html>
  );
}
