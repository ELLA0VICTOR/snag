import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", weight: "variable", axes: ["opsz"] });
const geist = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap", weight: ["400", "500"] });
export const metadata: Metadata = {
  title: "Snag — Compare how products fail",
  description: "Compare air fryers by what buyers reported and choose which failures matter to you.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={inter.variable + " " + geist.variable}><body>{children}</body></html>;
}
