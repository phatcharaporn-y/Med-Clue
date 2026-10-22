import Link from "next/link";
import LogoutLink from "./LogoutLink";

export type AdminNavKey =
  | "overview"
  | "users"
  | "content"
  | "medications"
  | "quizzes"
  | "simulations"
  | "results";

const navigation: { key: AdminNavKey; label: string; icon: string; href: string }[] = [
  { key: "overview", label: "ภาพรวม", icon: "▦", href: "/admin" },
  { key: "users", label: "จัดการผู้ใช้", icon: "♙", href: "/admin/users" },
  { key: "content", label: "จัดการบทเรียน", icon: "▤", href: "/admin/content" },
  { key: "quizzes", label: "แบบทดสอบ", icon: "✓", href: "/admin/quizzes" },
  { key: "simulations", label: "สถานการณ์จำลอง", icon: "◉", href: "/admin/simulations" },
  { key: "results", label: "ผลการเรียนรู้", icon: "◷", href: "/admin/results" },
];

export default function AdminSidebar({
  active,
  preview = false,
  name = "ผู้ดูแลระบบ",
  jobTitle = "Administrator",
}: {
  active: AdminNavKey;
  preview?: boolean;
  name?: string;
  jobTitle?: string;
}) {
  return (
    <aside className="admin-sidebar admin-sidebar-management">
      <Link className="admin-brand" href={preview ? "/admin?preview=admin" : "/admin"}>
        Med<span>Clue</span><small>ADMIN</small>
      </Link>
      <p className="admin-nav-label">เมนูผู้ดูแลระบบ</p>
      <nav className="admin-nav" aria-label="เมนูผู้ดูแลระบบ">
        {navigation.map((item) => {
          const href = preview ? `${item.href}${item.href.includes("?") ? "&" : "?"}preview=admin` : item.href;
          return (
            <Link className={`admin-nav-link${active === item.key ? " active" : ""}`} href={href} key={item.key}>
              <span>{item.icon}</span>{item.label}
            </Link>
          );
        })}
      </nav>
      <div className="admin-side-bottom">
        <div className="admin-account">
          <span className="admin-avatar">{name.slice(0, 1)}</span>
          <span><b>{name}</b><small>{jobTitle}</small></span>
          <span className="admin-account-dots">•••</span>
        </div>
        <Link href="/" className="admin-back-link">← <span>กลับหน้าสำหรับนักศึกษา</span></Link>
        {!preview && <LogoutLink className="admin-back-link" />}
      </div>
    </aside>
  );
}
