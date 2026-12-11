import { headers } from "next/headers";
import {
  Instrument_Sans,
  JetBrains_Mono,
  Noto_Sans_Ethiopic,
} from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { AdminBar } from "@/components/shell/AdminBar";
import { TopBar } from "@/components/shell/TopBar";
import { BottomTabBar } from "@/components/shell/BottomTabBar";
import { Footer } from "@/components/shell/Footer";
import { isAdmin } from "@/lib/auth";
import { getSelectedStudentId } from "@/lib/identity";
import { connectDB } from "@/lib/db";
import Student from "@/models/Student";
import { getSyncStatus } from "@/services/sync";
import { getOpenHelpCount } from "@/services/helpRequests";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const notoEthiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["400", "500"],
  variable: "--font-noto-ethiopic",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const bootcampName =
  process.env.NEXT_PUBLIC_BOOTCAMP_NAME || "Bootcamp Tracker";
const brandColor = process.env.NEXT_PUBLIC_BRAND_COLOR || "#0F766E";

export const metadata = {
  title: {
    default: bootcampName,
    template: `%s — ${bootcampName}`,
  },
  description:
    "Competitive programming bootcamp scoreboard, problems, and attendance tracker.",
};

async function getShellData(isAdminFlag = false) {
  try {
    await connectDB();
    const [students, syncState, openHelpCount] = await Promise.all([
      Student.find({ active: true }, { _id: 1, name: 1 })
        .sort({ name: 1 })
        .lean(),
      getSyncStatus(),
      isAdminFlag ? getOpenHelpCount() : Promise.resolve(0),
    ]);
    return {
      students: students.map((s) => ({
        _id: String(s._id),
        name: s.name,
      })),
      lastSyncedAt: syncState?.lastFinishedAt
        ? new Date(syncState.lastFinishedAt).toISOString()
        : null,
      openHelpCount,
    };
  } catch {
    return { students: [], lastSyncedAt: null, openHelpCount: 0 };
  }
}

export default async function RootLayout({ children }) {
  const [headerStore, admin, selectedStudentId] = await Promise.all([
    headers(),
    isAdmin(),
    getSelectedStudentId(),
  ]);
  const shellData = await getShellData(admin);

  const pathname = headerStore.get("x-pathname") || "";
  const isAdminRoute = pathname.startsWith("/admin");

  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${notoEthiopic.variable} ${jetbrainsMono.variable}`}
      style={{ "--brand": brandColor }}
    >
      <body
        data-admin={admin ? "true" : "false"}
        className="min-h-screen flex flex-col bg-paper text-ink"
      >
        {admin ? <AdminBar openHelpCount={shellData.openHelpCount ?? 0} /> : null}
        {!isAdminRoute ? (
          <TopBar
            bootcampName={bootcampName}
            students={shellData.students}
            selectedStudentId={selectedStudentId}
            isAdmin={admin}
          />
        ) : null}
        <div className="flex-1 flex flex-col">{children}</div>
        {!isAdminRoute ? (
          <>
            <Footer lastSyncedAt={shellData.lastSyncedAt} />
            <BottomTabBar />
          </>
        ) : null}
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
