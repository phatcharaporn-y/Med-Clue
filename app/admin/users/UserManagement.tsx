"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../../../components/AdminSidebar";
import { createSupabaseClient } from "../../../lib/supabase";

type Student = { id: string; studentId: string; name: string; email: string; faculty: string; year: string; role: string; status: string; gender: string };
type Admin = { id: string; name: string; title: string; status: string };
type Gate = "loading" | "ready" | "login" | "denied" | "error";

export default function UserManagement() {
  const [gate, setGate] = useState<Gate>("loading");
  const [students, setStudents] = useState<Student[]>([]);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [migrationNeeded, setMigrationNeeded] = useState(false);
  const [totalUsers, setTotalUsers] = useState(0);
  const [activeUsers, setActiveUsers] = useState(0);
  const [preview, setPreview] = useState(false);
  const [updatingId, setUpdatingId] = useState("");

  useEffect(() => {
    let active = true;
    const isPreview = process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).get("preview") === "admin";
    if (isPreview) {
      setPreview(true);
      setRows(
        [
          { id: "student-1", email: "kamonchanok@example.com", account_type: "student", status: "active" },
          { id: "student-2", email: "nattawut@example.com", account_type: "student", status: "active" },
          { id: "student-3", email: "pimchanok@example.com", account_type: "student", status: "suspended" },
          { id: "admin-1", email: "admin01@gmail.com", account_type: "admin", status: "active" },
        ],
        [
          { user_id: "student-1", student_id: "671234567-8", full_name: "กมลชนก ใจดี", email: "kamonchanok@example.com", faculty: "พยาบาลศาสตร์", year_of_study: 2, gender: "หญิง", role: "student" },
          { user_id: "student-2", student_id: "671234568-6", full_name: "ณัฐวุฒิ แสงทอง", email: "nattawut@example.com", faculty: "พยาบาลศาสตร์", year_of_study: 2, gender: "ชาย", role: "student" },
          { user_id: "student-3", student_id: "671234569-4", full_name: "พิมพ์ชนก วัฒนา", email: "pimchanok@example.com", faculty: "สาธารณสุขศาสตร์", year_of_study: 3, gender: "หญิง", role: "student" },
        ],
        [{ user_id: "admin-1", full_name: "admin lee", job_title: "อาจารย์" }],
      );
      setGate("ready");
      return () => { active = false; };
    }
    async function load() {
      try {
        const supabase = createSupabaseClient();
        const db = supabase as any;
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (!active) return;
        if (authError) throw authError;
        if (!user) { setGate("login"); return; }
        const { data: account, error: accountError } = await db.from("users").select("account_type").eq("id", user.id).maybeSingle();
        if (!active) return;
        if (accountError) throw accountError;
        if (account?.account_type !== "admin") { setGate("denied"); return; }

        const [accountResult, studentResult, adminResult] = await Promise.all([
          db.from("users").select("id,email,account_type,status"),
          db.from("students").select("user_id,student_id,full_name,email,faculty,year_of_study,gender,role"),
          db.from("admins").select("user_id,full_name,job_title"),
        ]);
        if (!active) return;
        const missingFields = [accountResult.error, studentResult.error].some((item) => item?.message.includes("column") || item?.code === "PGRST204");
        if (accountResult.error || studentResult.error || adminResult.error) {
          if (!missingFields) throw accountResult.error ?? studentResult.error ?? adminResult.error;
          setMigrationNeeded(true);
          const [accountsFallback, studentsFallback, adminsFallback] = await Promise.all([
            db.from("users").select("id,email,account_type"),
            db.from("students").select("user_id,student_id,full_name,email,faculty,role"),
            db.from("admins").select("user_id,full_name,job_title"),
          ]);
          if (accountsFallback.error || studentsFallback.error || adminsFallback.error) throw accountsFallback.error ?? studentsFallback.error ?? adminsFallback.error;
          setRows(accountsFallback.data ?? [], studentsFallback.data ?? [], adminsFallback.data ?? []);
        } else {
          setRows(accountResult.data ?? [], studentResult.data ?? [], adminResult.data ?? []);
        }
        setGate("ready");
      } catch (cause) {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Unable to load accounts");
        setGate("error");
      }
    }
    function setRows(accounts: Array<{ id: string; email: string; account_type: string; status?: string }>, studentRecords: Array<{ user_id: string; student_id: string | null; full_name: string; email: string; faculty: string | null; year_of_study?: number | null; gender?: string | null; role: string }>, adminRecords: Array<{ user_id: string; full_name: string; job_title: string }>) {
      const accountById = new Map(accounts.map((row) => [row.id, row]));
      setTotalUsers(accounts.length);
      setActiveUsers(accounts.filter((row) => (row.status ?? "active") === "active").length);
      setStudents(studentRecords.filter((row) => accountById.get(row.user_id)?.account_type === "student").map((row) => {
        const account = accountById.get(row.user_id)!;
        return { id: row.user_id, studentId: row.student_id || "—", name: row.full_name || "—", email: row.email || account.email || "—", faculty: row.faculty || "—", year: row.year_of_study ? String(row.year_of_study) : "—", role: row.role || "student", status: account.status || "active", gender: row.gender || "—" };
      }));
      setAdmins(adminRecords.filter((row) => accountById.get(row.user_id)?.account_type === "admin").map((row) => ({ id: row.user_id, name: row.full_name || "—", title: row.job_title || "—", status: accountById.get(row.user_id)?.status ?? "active" })));
    }
    void load();
    return () => { active = false; };
  }, []);

  const filteredStudents = useMemo(() => filterRows(students, search), [students, search]);
  const filteredAdmins = useMemo(() => filterRows(admins, search), [admins, search]);

  async function toggleStatus(userId: string, currentStatus: string) {
    const nextStatus = currentStatus === "active" ? "suspended" : "active";
    setUpdatingId(userId);
    setError("");
    if (preview) {
      setStudents((rows) => rows.map((row) => row.id === userId ? { ...row, status: nextStatus } : row));
      setAdmins((rows) => rows.map((row) => row.id === userId ? { ...row, status: nextStatus } : row));
      setActiveUsers((count) => count + (nextStatus === "active" ? 1 : -1));
      setUpdatingId("");
      return;
    }
    try {
      const db = createSupabaseClient() as any;
      const { error: updateError } = await db.from("users").update({ status: nextStatus, updated_at: new Date().toISOString() }).eq("id", userId);
      if (updateError) throw updateError;
      setStudents((rows) => rows.map((row) => row.id === userId ? { ...row, status: nextStatus } : row));
      setAdmins((rows) => rows.map((row) => row.id === userId ? { ...row, status: nextStatus } : row));
      setActiveUsers((count) => count + (nextStatus === "active" ? 1 : -1));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "เปลี่ยนสถานะไม่สำเร็จ");
    } finally {
      setUpdatingId("");
    }
  }

  if (gate !== "ready") {
    const title = gate === "loading" ? "กำลังโหลดข้อมูลผู้ใช้" : gate === "login" ? "กรุณาเข้าสู่ระบบ" : gate === "denied" ? "ไม่มีสิทธิ์เข้าถึงหน้านี้" : "โหลดข้อมูลไม่สำเร็จ";
    return <main className="admin-gate"><section><p className="admin-kicker">MEDCLUE ADMINISTRATION</p><h1>{title}</h1><p>{gate === "error" ? error : "หน้านี้สำหรับผู้ดูแลระบบเท่านั้น"}</p>{gate === "login" && <Link className="admin-report-button" href="/login">ไปหน้าเข้าสู่ระบบ →</Link>}</section></main>;
  }

  return <div className="admin-shell admin-shell-management">
    <AdminSidebar active="users" preview={preview} name="ผู้ดูแลระบบ" jobTitle="Administrator" />
    <main className="admin-main">
      <header className="admin-topbar"><div><span className="admin-breadcrumb">จัดการระบบ <b>/</b> จัดการข้อมูลผู้ใช้</span></div><Link className="admin-report-button" href="/admin">กลับหน้าภาพรวม</Link></header>
      <div className="admin-content admin-management-content admin-users-page">
        <section className="admin-welcome"><div><p className="admin-kicker">USER DIRECTORY</p><h1>จัดการข้อมูลผู้ใช้</h1><p>ข้อมูลบัญชีนักศึกษาและผู้ดูแลระบบ</p></div></section>
        <section className="admin-manage-stats admin-user-stats" aria-label="สรุปผู้ใช้">
          <article><span>ผู้ใช้ทั้งหมด</span><b>{totalUsers}</b><small>นักศึกษาและผู้ดูแลระบบ</small></article>
          <article><span>สถานะใช้งาน</span><b>{activeUsers}</b><small>บัญชีที่สามารถใช้งานได้</small></article>
        </section>
        {migrationNeeded && <p className="admin-users-note">ยังไม่ได้เพิ่มคอลัมน์ชั้นปี เพศ และสถานะในฐานข้อมูล จึงแสดงค่าเริ่มต้นในบางช่อง รันไฟล์ <code>supabase/student-profile-fields.sql</code> เพื่อใช้ข้อมูลครบ</p>}
        {error && <p className="admin-users-note admin-users-error" role="alert">เปลี่ยนสถานะไม่สำเร็จ: {error}</p>}
        <section className="admin-manage-panel admin-panel">
          <div className="admin-manage-toolbar"><label className="admin-search-field"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาชื่อ อีเมล หรือรหัสนักศึกษา" /></label></div>
          <div className="admin-users-section"><div className="admin-panel-heading"><div><h2>นักศึกษา</h2><p>{filteredStudents.length} บัญชี</p></div></div>
            <div className="admin-table-wrap"><table className="admin-table admin-manage-table"><thead><tr>{["รหัสนักศึกษา", "ชื่อ-นามสกุล", "อีเมล", "คณะ", "ชั้นปี", "สิทธิ์", "สถานะ", "เพศ"].map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>
              {filteredStudents.map((row) => <tr key={row.id}><td>{row.studentId}</td><td><b>{row.name}</b></td><td>{row.email}</td><td>{row.faculty}</td><td>{row.year}</td><td>นักศึกษา</td><td><button className={`admin-status-pill admin-status-clickable${row.status !== "active" ? " muted" : ""}`} type="button" disabled={updatingId === row.id} aria-label={`เปลี่ยนสถานะ ${row.name}`} onClick={() => void toggleStatus(row.id, row.status)}>{updatingId === row.id ? "กำลังบันทึก…" : row.status === "active" ? "ใช้งาน" : "ระงับ"}</button></td><td>{row.gender}</td></tr>)}
              {!filteredStudents.length && <tr><td className="admin-empty-row" colSpan={8}>ไม่พบข้อมูลนักศึกษา</td></tr>}
            </tbody></table></div>
          </div>
          <div className="admin-users-section"><div className="admin-panel-heading"><div><h2>ผู้ดูแลระบบ</h2><p>{filteredAdmins.length} บัญชี</p></div></div>
            <div className="admin-table-wrap"><table className="admin-table admin-manage-table"><thead><tr><th>ชื่อ-นามสกุล</th><th>ตำแหน่ง</th><th>สถานะ</th></tr></thead><tbody>
              {filteredAdmins.map((row) => <tr key={row.id}><td><b>{row.name}</b></td><td>{row.title}</td><td><button className={`admin-status-pill admin-status-clickable${row.status !== "active" ? " muted" : ""}`} type="button" disabled={updatingId === row.id} aria-label={`เปลี่ยนสถานะ ${row.name}`} onClick={() => void toggleStatus(row.id, row.status)}>{updatingId === row.id ? "กำลังบันทึก…" : row.status === "active" ? "ใช้งาน" : "ระงับ"}</button></td></tr>)}
              {!filteredAdmins.length && <tr><td className="admin-empty-row" colSpan={3}>ไม่พบข้อมูลผู้ดูแลระบบ</td></tr>}
            </tbody></table></div>
          </div>
        </section>
      </div>
    </main>
  </div>;
}

function filterRows<T extends Record<string, string>>(rows: T[], search: string) {
  const query = search.trim().toLocaleLowerCase("th-TH");
  return query ? rows.filter((row) => Object.values(row).some((value) => value.toLocaleLowerCase("th-TH").includes(query))) : rows;
}
