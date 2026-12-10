"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createSupabaseClient } from "../../lib/supabase";
import AdminSidebar from "../../components/AdminSidebar";

type AdminSummary = {
  student_count: number;
  active_today: number;
  activities_7d: number;
  average_score: number | null;
  weekly_activity: { day: string; count: number }[];
  recent_activities: {
    activity_type: string;
    score: number | null;
    student_name: string;
    student_id: string | null;
  }[];
};

type Gate = "loading" | "ready" | "login" | "denied" | "error";
const emptySummary: AdminSummary = {
  student_count: 0,
  active_today: 0,
  activities_7d: 0,
  average_score: null,
  weekly_activity: [],
  recent_activities: [],
};

function MetricIcon({ name }: { name: string }) {
  const common = { width: 21, height: 21, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  if (name === "users") return <svg {...common}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20v-1.5A4.5 4.5 0 0 1 7 14h4a4.5 4.5 0 0 1 4.5 4.5V20M16 4.8a3.5 3.5 0 0 1 0 6.6M18 14h1a3.5 3.5 0 0 1 3.5 3.5V20" /></svg>;
  if (name === "activity") return <svg {...common}><path d="M3 12h4l2.2-6 4.1 12 2.2-6H21" /></svg>;
  if (name === "book") return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21zM4 5.5v13A2.5 2.5 0 0 1 6.5 16H20" /></svg>;
  return <svg {...common}><path d="M3 3v18h18M7 14l4-4 4 3 6-7" /></svg>;
}

export default function AdminHomePage() {
  const [gate, setGate] = useState<Gate>("loading");
  const [gateMessage, setGateMessage] = useState("");
  const [summary, setSummary] = useState(emptySummary);
  const [demoMode, setDemoMode] = useState(false);
  const [adminName, setAdminName] = useState("ผู้ดูแลระบบ");
  const [jobTitle, setJobTitle] = useState("Administrator");

  useEffect(() => {
    const isLocalAdminPreview =
      process.env.NODE_ENV === "development" &&
      new URLSearchParams(window.location.search).get("preview") === "admin";

    if (isLocalAdminPreview) {
      const today = new Date();
      const dailyCounts = [8, 13, 9, 20, 16, 22, 12];
      setDemoMode(true);
      setAdminName("admin lee");
      setJobTitle("อาจารย์");
      setSummary({
        student_count: 128,
        active_today: 36,
        activities_7d: 214,
        average_score: 84.5,
        weekly_activity: dailyCounts.map((count, index) => {
          const day = new Date(today);
          day.setDate(today.getDate() - (6 - index));
          const localDate = new Date(day.getTime() - day.getTimezoneOffset() * 60_000);
          return { day: localDate.toISOString().slice(0, 10), count };
        }),
        recent_activities: [],
      });
      setGate("ready");
      return;
    }

    let disposed = false;
    let supabase: ReturnType<typeof createSupabaseClient>;

    try {
      supabase = createSupabaseClient();
    } catch (error) {
      setGate("error");
      setGateMessage(error instanceof Error ? error.message : "ตั้งค่า Supabase ไม่ครบ");
      return;
    }

    async function loadDashboard() {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (disposed) return;
      if (userError) {
        setGate("error");
        setGateMessage(userError.message);
        return;
      }
      if (!user) {
        setGate("login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("account_type")
        .eq("id", user.id)
        .maybeSingle();
      if (disposed) return;
      if (profileError) {
        setGate("error");
        setGateMessage(profileError.message);
        return;
      }
      const account = profile as unknown as { account_type: string } | null;
      if (account?.account_type !== "admin") {
        setGate("denied");
        return;
      }

      const { data: adminRecord } = await supabase
        .from("admins")
        .select("full_name, job_title")
        .eq("user_id", user.id)
        .maybeSingle();
      if (disposed) return;
      const admin = adminRecord as unknown as { full_name: string; job_title: string } | null;
      if (admin) {
        setAdminName(admin.full_name || "ผู้ดูแลระบบ");
        setJobTitle(admin.job_title || "Administrator");
      }

      const { data, error: summaryError } = await supabase.rpc("get_admin_dashboard_summary");
      if (disposed) return;
      if (summaryError) {
        setGate("error");
        setGateMessage(summaryError.message);
        return;
      }
      setSummary({ ...emptySummary, ...(data as Partial<AdminSummary>) });
      setGate("ready");
    }

    void loadDashboard();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setGate("login");
      else window.setTimeout(() => { if (!disposed) void loadDashboard(); }, 0);
    });

    return () => {
      disposed = true;
      subscription.unsubscribe();
    };
  }, []);

  if (gate !== "ready") {
    const title = gate === "loading" ? "กำลังเชื่อมต่อ Supabase…" : gate === "login" ? "กรุณาเข้าสู่ระบบ" : gate === "denied" ? "บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ" : "เชื่อมต่อ Supabase ไม่สำเร็จ";
    return <main className="admin-gate"><section><p className="admin-kicker">MEDCLUE ADMINISTRATION</p><h1>{title}</h1><p>{gate === "denied" ? "เข้าสู่ระบบด้วยบัญชีที่กำหนด role เป็น admin" : gateMessage}</p>{gate === "login" || gate === "denied" ? <Link className="admin-report-button" href="/login">ไปหน้าเข้าสู่ระบบ <span>→</span></Link> : null}</section></main>;
  }

  const metrics = [
    { label: "นักศึกษาทั้งหมด", value: summary.student_count.toLocaleString("th-TH"), change: "บัญชีที่สมัครไว้", icon: "users", tone: "blue" },
    { label: "กำลังใช้งานวันนี้", value: summary.active_today.toLocaleString("th-TH"), change: "นักศึกษาที่ทำกิจกรรมวันนี้", icon: "activity", tone: "green" },
    { label: "กิจกรรม 7 วัน", value: summary.activities_7d.toLocaleString("th-TH"), change: "บันทึกในระบบ", icon: "book", tone: "violet" },
    { label: "ผลประเมินเฉลี่ย", value: summary.average_score === null ? "—" : `${summary.average_score}%`, change: "จากกิจกรรมที่มีคะแนน", icon: "chart", tone: "orange" },
  ];
  const chart = summary.weekly_activity.map((item) => ({
    day: new Intl.DateTimeFormat("th-TH", { weekday: "short" }).format(new Date(`${item.day}T12:00:00`)),
    value: item.count,
  }));
  const chartMax = Math.max(1, ...chart.map((item) => item.value));
  const recentStudents = summary.recent_activities.map((item, index) => ({
    initials: (item.student_name || "นศ.").replace(/\s+/g, "").slice(0, 2),
    name: item.student_name || "นักศึกษา",
    id: item.student_id || "—",
    activity: item.activity_type,
    score: item.score === null ? "เสร็จสิ้น" : `${item.score}%`,
    tone: ["blue", "violet", "green", "orange"][index % 4],
  }));

  return (
    <div className="admin-shell admin-shell-management">
      <AdminSidebar active="overview" preview={demoMode} name={adminName} jobTitle={jobTitle} />

      <main className="admin-main" id="overview">
        <header className="admin-topbar">
          <div><span className="admin-breadcrumb">แดชบอร์ด <b>/</b> ภาพรวม</span></div>
          <div className="admin-top-actions"><button type="button" className="admin-icon-button" aria-label="การแจ้งเตือน"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg><i /></button><span className="admin-top-avatar">{adminName.slice(0, 1)}</span></div>
        </header>

        <div className="admin-content">
          <section className="admin-welcome">
            <Link className="admin-report-button" href="/simulation-result">ดูผลการประเมิน <span>↗</span></Link>
          </section>

          <section className="admin-metrics" aria-label="สถิติภาพรวม">
            {metrics.map((metric) => <article className="admin-metric-card" key={metric.label}>
              <div className={`admin-metric-icon ${metric.tone}`}><MetricIcon name={metric.icon} /></div>
              <div className="admin-metric-label">{metric.label}</div>
              <div className="admin-metric-value">{metric.value}</div>
              <div className="admin-metric-change">{metric.change}</div>
            </article>)}
          </section>

          <section className="admin-insights-grid">
            <article className="admin-panel admin-activity-panel">
              <div className="admin-panel-heading"><div><h2>กิจกรรมการเรียนรู้</h2><p>จำนวนผู้เข้าเรียนในช่วง 7 วันที่ผ่านมา</p></div><span className="admin-period">7 วันที่ผ่านมา⌄</span></div>
              <div className="admin-chart-summary"><strong>{summary.activities_7d.toLocaleString("th-TH")}</strong><span>กิจกรรมทั้งหมดใน 7 วัน <b>Supabase</b></span></div>
              <div className="admin-chart" role="img" aria-label="กราฟกิจกรรมการเรียนรู้ 7 วัน">
                {chart.map((item) => <div className="admin-chart-column" key={item.day}><div className="admin-chart-track"><span style={{ height: `${item.value ? Math.max(4, item.value / chartMax * 100) : 0}%` }} /></div><small>{item.day}</small></div>)}
              </div>
            </article>

            <article className="admin-panel admin-content-panel" id="content">
              <div className="admin-panel-heading"><div><h2>สรุปการมีส่วนร่วม</h2><p>ข้อมูลกิจกรรมจาก Supabase</p></div><span className="admin-content-icon">▤</span></div>
              <div className="admin-content-stat"><span>ผู้เรียนที่ใช้งานวันนี้</span><b>{summary.active_today} <small>/ {summary.student_count}</small></b><div className="admin-mini-track"><i style={{ width: `${summary.student_count ? Math.min(100, summary.active_today / summary.student_count * 100) : 0}%` }} /></div></div>
              <div className="admin-content-stat"><span>คะแนนเฉลี่ย</span><b>{summary.average_score === null ? "—" : `${summary.average_score}%`}</b><div className="admin-mini-track orange"><i style={{ width: `${summary.average_score ?? 0}%` }} /></div></div>
              <span className="admin-text-link">อัปเดตตามกิจกรรมที่บันทึกล่าสุด</span>
            </article>
          </section>

          <section className="admin-panel admin-students-panel" id="students">
            <div className="admin-panel-heading admin-students-heading"><div><h2>กิจกรรมนักศึกษาล่าสุด</h2><p>ความคืบหน้าล่าสุดจากผู้เรียน</p></div><Link className="admin-text-link" href="/simulation-history">ดูประวัติทั้งหมด <span>→</span></Link></div>
            <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>นักศึกษา</th><th>กิจกรรมล่าสุด</th><th>ผลลัพธ์</th></tr></thead><tbody>
              {recentStudents.map((student, index) => <tr key={`${student.id}-${index}`}><td><div className="admin-student-cell"><span className={`admin-student-avatar ${student.tone}`}>{student.initials}</span><span><b>{student.name}</b><small>{student.id}</small></span></div></td><td>{student.activity}</td><td><span className={`admin-result ${student.score === "เสร็จสิ้น" ? "in-progress" : ""}`}>{student.score}</span></td></tr>)}
              {recentStudents.length === 0 && <tr><td colSpan={3} className="admin-empty-row">ยังไม่มีข้อมูลกิจกรรม นักศึกษาสามารถเริ่มจากแบบทดสอบก่อนเรียนได้</td></tr>}
            </tbody></table></div>
          </section>

        </div>
      </main>
    </div>
  );
}
