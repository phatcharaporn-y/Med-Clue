import DashboardShell from "./DashboardShell";
import Link from "next/link";

export default function RoutePlaceholder({
  title,
  nextHref,
  nextLabel,
  page = "other",
}: {
  title: string;
  nextHref?: string;
  nextLabel?: string;
  page?: "other";
}) {
  return (
    <DashboardShell page={page} title={title}>
      <main className="dashboard-content">
        <h1>{title}</h1>
        <p>หน้านี้เตรียมโครงเส้นทางไว้แล้ว รอพัฒนาเนื้อหาและ UI ในขั้นถัดไป</p>
        {nextHref && nextLabel && <Link href={nextHref}>{nextLabel}</Link>}
      </main>
    </DashboardShell>
  );
}
