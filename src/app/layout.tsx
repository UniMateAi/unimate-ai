import type { Metadata } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";

const fun = Fredoka({ variable: "--font-fun", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Nunito({ variable: "--font-body", subsets: ["latin"], weight: ["400", "600", "700", "800", "900"] });

export const metadata: Metadata = {
  title: "UniMate AI: level up your uni grades",
  description:
    "Track every assessment, its weight and due date, see exactly what you need for your target grade, and earn XP, pets and streaks while you study.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fun.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col text-slate-800">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
