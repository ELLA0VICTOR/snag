import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", weight: "variable", axes: ["opsz"] });
const geist = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap", weight: ["400", "500"] });
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SNAG_PUBLIC_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")),
  title: "Snag — Buy what breaks least",
  description: "Compare Amazon products by the problems buyers reported. See the reviews behind each rate and rank products by what matters to you.",
  openGraph: { title:"Snag — Buy what breaks least", description:"Compare Amazon products by the problems buyers reported, with the reviews behind every rate.", siteName:"Snag", type:"website" },
  twitter: { card:"summary_large_image" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={inter.variable + " " + geist.variable}><body>{children}</body></html>;
}
