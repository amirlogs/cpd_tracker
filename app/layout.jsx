import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const bootcampName =
  process.env.NEXT_PUBLIC_BOOTCAMP_NAME || "Bootcamp Tracker";
const accentColor = process.env.NEXT_PUBLIC_ACCENT || "#1D4ED8";

export const metadata = {
  title: {
    default: bootcampName,
    template: `%s — ${bootcampName}`,
  },
  description:
    "Competitive programming bootcamp progress, leaderboard, problems, and attendance tracker.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      style={{ "--accent": accentColor }}
    >
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <Navbar bootcampName={bootcampName} />
        <div className="flex-1 flex flex-col">{children}</div>
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
