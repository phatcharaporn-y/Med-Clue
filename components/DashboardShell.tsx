import Link from "next/link";
import type { ReactNode } from "react";
import LogoutLink from "./LogoutLink";

function HomeIcon({ name }: { name: "home" | "book" | "target" | "history" | "check" }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (name === "home") return <svg {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" /></svg>;
  if (name === "book") return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" /><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20" /></svg>;
  if (name === "target") return <svg {...common}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><path d="m12 12 7-7m-3 0h3v3" /></svg>;
  if (name === "history") return <svg {...common}><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5m4-1v5l3 2" /></svg>;
  return <svg {...common}><rect x="4" y="3" width="16" height="18" rx="3" /><path d="m8 12 2.5 2.5L16 9" /></svg>;
}

export default function DashboardShell({
  page,
  title,
  children,
}: {
  page: "home" | "lessons" | "drug-card" | "other";
  title?: string;
  children: ReactNode;
}) {
  const pageTitle = title ?? (page === "home" ? "หน้าแรก" : page === "drug-card" ? "โซนเรียนรู้ / Drug Card" : "โซนเรียนรู้");

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="MedClue หน้าหลัก"><span>MED</span> CLUE</Link>
        <nav className="side-nav" aria-label="เมนูหลัก">
          <Link className={`nav-link${page === "home" ? " active" : ""}`} href="/" aria-current={page === "home" ? "page" : undefined}><HomeIcon name="home" /><span>หน้าแรก</span></Link>
          <Link className={`nav-link${page === "lessons" || page === "drug-card" ? " active" : ""}`} href="/lessons" aria-current={page === "lessons" || page === "drug-card" ? "page" : undefined}><HomeIcon name="book" /><span>โซนเรียนรู้</span></Link>
          <Link className="nav-link" href="/game"><HomeIcon name="target" /><span>เล่น Simulation</span></Link>
          <Link className="nav-link" href="/simulation-history"><HomeIcon name="history" /><span>ประวัติของฉัน</span></Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="mini-profile">
            <span className="avatar-small">พ</span>
            <div><strong>พัชพร อยู่ดีมี</strong><small>นักศึกษาคณะพยาบาลชั้นปีที่ 2</small></div>
          </div>
          <LogoutLink />
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumbs"><span>MedClue</span><b>/</b><strong>{pageTitle}</strong></div>
          <Link className="profile-button" href="/profile" aria-label="โปรไฟล์">พ</Link>
        </header>
        {children}
        <footer className="dashboard-footer">
          <div className="footer-brand"><Link href="/"><span>MED</span> CLUE</Link><p>เรียนรู้ • ฝึกฝน • เติบโตไปด้วยกัน</p></div>
          <div className="footer-links">
            <div><b>เมนูแนะนำ</b><Link href="/lessons">โซนเรียนรู้</Link><Link href="/game">เริ่ม Simulation</Link></div>
            <div><b>ช่วยเหลือ</b><Link href="/how-to-play">วิธีการใช้งาน</Link><Link href="/lessons">ติดต่อเรา</Link></div>
            <div className="footer-note"><b>MEDCLUE</b><p>แพลตฟอร์มฝึกทักษะ<br />สำหรับนักศึกษาพยาบาล</p></div>
          </div>
          <div className="footer-bottom"><span>© MedClue 2026 · สงวนลิขสิทธิ์</span><span>Terms &amp; Conditions　　Privacy Policy</span></div>
        </footer>
      </div>
    </div>
  );
}
