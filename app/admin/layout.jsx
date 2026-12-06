import { AdminShell } from "@/components/admin/AdminShell";

const bootcampName =
  process.env.NEXT_PUBLIC_BOOTCAMP_NAME || "Bootcamp Tracker";

export default function AdminLayout({ children }) {
  return <AdminShell bootcampName={bootcampName}>{children}</AdminShell>;
}
