"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createSupabaseClient } from "../../lib/supabase";
import AdminSidebar, { type AdminNavKey } from "../../components/AdminSidebar";

type Row = Record<string, string> & { id: string };
type Field = { key: string; label: string; placeholder?: string; options?: string[]; multiline?: boolean };
type Section = Exclude<AdminNavKey, "overview">;

type SectionConfig = {
  title: string;
  description: string;
  singular: string;
  searchPlaceholder: string;
  columns: { key: string; label: string }[];
  fields: Field[];
  initialRows: Row[];
  readOnly?: boolean;
};

const configurations: Record<Section, SectionConfig> = {
  users: {
    title: "จัดการข้อมูลผู้ใช้งาน",
    description: "ตรวจสอบข้อมูลบัญชีนักศึกษาและสิทธิ์การใช้งาน",
    singular: "ผู้ใช้งาน",
    searchPlaceholder: "ค้นหาชื่อ อีเมล หรือรหัสนักศึกษา",
    columns: [{ key: "studentId", label: "รหัสนักศึกษา" }, { key: "name", label: "ชื่อ-นามสกุล" }, { key: "email", label: "อีเมล" }, { key: "faculty", label: "คณะ" }, { key: "role", label: "สิทธิ์" }, { key: "status", label: "สถานะ" }],
    fields: [
      { key: "studentId", label: "รหัสนักศึกษา", placeholder: "67XXXXXXXX-X" },
      { key: "name", label: "ชื่อ-นามสกุล", placeholder: "ชื่อ นามสกุล" },
      { key: "email", label: "อีเมล", placeholder: "student@example.com" },
      { key: "faculty", label: "คณะที่เรียน", placeholder: "คณะพยาบาลศาสตร์" },
      { key: "role", label: "สิทธิ์การใช้งาน", options: ["นักศึกษา", "ผู้ดูแลระบบ"] },
      { key: "status", label: "สถานะบัญชี", options: ["ใช้งาน", "ระงับชั่วคราว"] },
    ],
    initialRows: [
      { id: "u1", studentId: "671234567-8", name: "กมลชนก ใจดี", email: "kamonchanok@example.com", faculty: "พยาบาลศาสตร์", role: "นักศึกษา", status: "ใช้งาน" },
      { id: "u2", studentId: "671234568-6", name: "ณัฐวุฒิ แสงทอง", email: "nattawut@example.com", faculty: "พยาบาลศาสตร์", role: "นักศึกษา", status: "ใช้งาน" },
      { id: "u3", studentId: "671234569-4", name: "พิมพ์ชนก วัฒนา", email: "pimchanok@example.com", faculty: "สาธารณสุขศาสตร์", role: "นักศึกษา", status: "ระงับชั่วคราว" },
    ],
  },
  content: {
    title: "จัดการบทเรียน",
    description: "เพิ่ม แก้ไข ลบ และเผยแพร่เนื้อหาความรู้เรื่องการบริหารยา",
    singular: "บทเรียน",
    searchPlaceholder: "ค้นหาชื่อบทเรียนหรือหมวดหมู่",
    columns: [{ key: "title", label: "ชื่อบทเรียน" }, { key: "category", label: "หมวดหมู่" }, { key: "lessons", label: "หัวข้อย่อย" }, { key: "updated", label: "แก้ไขล่าสุด" }, { key: "status", label: "การเผยแพร่" }],
    fields: [
      { key: "title", label: "ชื่อบทเรียน", placeholder: "เช่น หลัก 10R ในการบริหารยา" },
      { key: "category", label: "หมวดหมู่", placeholder: "หลักการบริหารยา" },
      { key: "lessons", label: "จำนวนหัวข้อย่อย", placeholder: "4" },
      { key: "summary", label: "คำอธิบายบทเรียน", placeholder: "สรุปเนื้อหาที่ผู้เรียนจะได้ศึกษา", multiline: true },
      { key: "status", label: "สถานะ", options: ["เผยแพร่แล้ว", "ฉบับร่าง"] },
    ],
    initialRows: [
      { id: "c1", title: "หลัก 10R ในการบริหารยา", category: "ความปลอดภัย", lessons: "6 หัวข้อ", updated: "22 ต.ค. 2569", status: "เผยแพร่แล้ว", summary: "หลักการตรวจสอบความถูกต้องก่อนบริหารยา" },
      { id: "c2", title: "การคำนวณขนาดยา", category: "ทักษะพื้นฐาน", lessons: "4 หัวข้อ", updated: "20 ต.ค. 2569", status: "เผยแพร่แล้ว", summary: "การคำนวณยาและการแปลงหน่วยที่ใช้ในการฝึก" },
      { id: "c3", title: "การให้ยาทางหลอดเลือดดำ", category: "วิธีบริหารยา", lessons: "3 หัวข้อ", updated: "18 ต.ค. 2569", status: "ฉบับร่าง", summary: "แนวทางการเตรียมและให้ยาทางหลอดเลือดดำ" },
    ],
  },
  medications: {
    title: "จัดการข้อมูลยา",
    description: "จัดการรายละเอียดและข้อควรระวังของยาที่ใช้ในการเรียนรู้",
    singular: "ข้อมูลยา",
    searchPlaceholder: "ค้นหาชื่อสามัญ ชื่อการค้า หรือกลุ่มยา",
    columns: [{ key: "name", label: "ชื่อยา" }, { key: "generic", label: "ชื่อสามัญ" }, { key: "category", label: "กลุ่มยา" }, { key: "route", label: "วิธีให้ยา" }, { key: "status", label: "สถานะ" }],
    fields: [
      { key: "name", label: "ชื่อยา", placeholder: "ชื่อยาที่แสดงในบทเรียน" },
      { key: "generic", label: "ชื่อสามัญ", placeholder: "Generic name" },
      { key: "category", label: "กลุ่มยา", placeholder: "เช่น ยาปฏิชีวนะ" },
      { key: "dose", label: "ขนาดยา", placeholder: "ขนาดยาและหน่วย" },
      { key: "route", label: "วิธีให้ยา", placeholder: "รับประทาน / IV / IM" },
      { key: "warning", label: "ข้อควรระวัง", placeholder: "ข้อควรตรวจสอบก่อนให้ยา", multiline: true },
      { key: "status", label: "สถานะ", options: ["เผยแพร่แล้ว", "ฉบับร่าง"] },
    ],
    initialRows: [
      { id: "m1", name: "พาราเซตามอล", generic: "Paracetamol", category: "ยาแก้ปวด", route: "รับประทาน", dose: "500 mg", warning: "ตรวจสอบขนาดยารวมต่อวัน", status: "เผยแพร่แล้ว" },
      { id: "m2", name: "อะม็อกซีซิลลิน", generic: "Amoxicillin", category: "ยาปฏิชีวนะ", route: "รับประทาน", dose: "500 mg", warning: "สอบถามประวัติแพ้ยาเพนิซิลลิน", status: "เผยแพร่แล้ว" },
      { id: "m3", name: "อินซูลิน Regular", generic: "Regular insulin", category: "ฮอร์โมน", route: "ฉีดใต้ผิวหนัง", dose: "ตามแผนการรักษา", warning: "ตรวจระดับน้ำตาลและชนิดอินซูลิน", status: "ฉบับร่าง" },
    ],
  },
  quizzes: {
    title: "จัดการแบบทดสอบ",
    description: "จัดการข้อสอบ ตัวเลือก เฉลย และชุดทดสอบก่อนเรียนหรือหลังเรียน",
    singular: "แบบทดสอบ",
    searchPlaceholder: "ค้นหาชุดข้อสอบหรือหัวข้อ",
    columns: [{ key: "title", label: "ชุดแบบทดสอบ" }, { key: "stage", label: "ช่วงการทดสอบ" }, { key: "questions", label: "จำนวนข้อ" }, { key: "updated", label: "แก้ไขล่าสุด" }, { key: "status", label: "สถานะ" }],
    fields: [
      { key: "title", label: "ชื่อแบบทดสอบ", placeholder: "ชื่อชุดข้อสอบ" },
      { key: "stage", label: "ช่วงการทดสอบ", options: ["ก่อนเรียน", "หลังเรียน"] },
      { key: "questions", label: "จำนวนข้อ", placeholder: "10" },
      { key: "question", label: "ตัวอย่างคำถาม", placeholder: "พิมพ์คำถามที่ต้องการเพิ่ม", multiline: true },
      { key: "choiceA", label: "ตัวเลือก ก", placeholder: "ตัวเลือกคำตอบ" },
      { key: "choiceB", label: "ตัวเลือก ข", placeholder: "ตัวเลือกคำตอบ" },
      { key: "choiceC", label: "ตัวเลือก ค", placeholder: "ตัวเลือกคำตอบ" },
      { key: "choiceD", label: "ตัวเลือก ง", placeholder: "ตัวเลือกคำตอบ" },
      { key: "answer", label: "เฉลย", options: ["ก", "ข", "ค", "ง"] },
      { key: "status", label: "สถานะ", options: ["เผยแพร่แล้ว", "ฉบับร่าง"] },
    ],
    initialRows: [
      { id: "q1", title: "แบบทดสอบก่อนเรียน: การบริหารยา", stage: "ก่อนเรียน", questions: "10 ข้อ", updated: "21 ต.ค. 2569", status: "เผยแพร่แล้ว", question: "ก่อนให้ยาควรตรวจสอบสิ่งใดเป็นอันดับแรก?", choiceA: "ชื่อผู้ป่วย", choiceB: "สีของยา", choiceC: "เวลาเยี่ยม", choiceD: "เลขห้อง", answer: "ก" },
      { id: "q2", title: "แบบทดสอบหลังเรียน: หลัก 10R", stage: "หลังเรียน", questions: "15 ข้อ", updated: "20 ต.ค. 2569", status: "เผยแพร่แล้ว", question: "หลัก Right patient หมายถึงอะไร?", choiceA: "ยาที่ถูกต้อง", choiceB: "ผู้ป่วยที่ถูกต้อง", choiceC: "เวลาที่ถูกต้อง", choiceD: "ขนาดยาที่ถูกต้อง", answer: "ข" },
      { id: "q3", title: "การคำนวณขนาดยา", stage: "หลังเรียน", questions: "8 ข้อ", updated: "17 ต.ค. 2569", status: "ฉบับร่าง", question: "คำนวณขนาดยาจากคำสั่งแพทย์", choiceA: "", choiceB: "", choiceC: "", choiceD: "", answer: "ก" },
    ],
  },
  simulations: {
    title: "จัดการสถานการณ์จำลอง",
    description: "จัดการเคส ระดับความยาก ประวัติผู้ป่วย และคำสั่งการรักษา",
    singular: "สถานการณ์จำลอง",
    searchPlaceholder: "ค้นหาชื่อสถานการณ์หรือผู้ป่วย",
    columns: [{ key: "title", label: "สถานการณ์" }, { key: "difficulty", label: "ระดับความยาก" }, { key: "patient", label: "ผู้ป่วย" }, { key: "orders", label: "คำสั่งการรักษา" }, { key: "status", label: "สถานะ" }],
    fields: [
      { key: "title", label: "ชื่อสถานการณ์", placeholder: "เช่น ผู้ป่วยหลังผ่าตัด" },
      { key: "difficulty", label: "ระดับความยาก", options: ["เริ่มต้น", "ปานกลาง", "ขั้นสูง"] },
      { key: "patient", label: "ข้อมูลผู้ป่วย", placeholder: "ชื่อ อายุ และข้อมูลพื้นฐาน" },
      { key: "history", label: "ประวัติผู้ป่วย", placeholder: "โรคประจำตัว ประวัติแพ้ยา และอาการ", multiline: true },
      { key: "orders", label: "คำสั่งการรักษา", placeholder: "รายการยา ขนาดยา และเวลา", multiline: true },
      { key: "status", label: "สถานะ", options: ["เผยแพร่แล้ว", "ฉบับร่าง"] },
    ],
    initialRows: [
      { id: "s1", title: "ผู้ป่วยหลังผ่าตัด", difficulty: "เริ่มต้น", patient: "หญิง อายุ 54 ปี", history: "แพ้ยาเพนิซิลลิน ปวดแผลหลังผ่าตัด", orders: "Paracetamol 500 mg PO prn", status: "เผยแพร่แล้ว" },
      { id: "s2", title: "ผู้ป่วยเบาหวานก่อนอาหาร", difficulty: "ปานกลาง", patient: "ชาย อายุ 62 ปี", history: "เบาหวานชนิดที่ 2 น้ำตาลในเลือดสูง", orders: "ตรวจ DTX และให้ Insulin ตาม sliding scale", status: "เผยแพร่แล้ว" },
      { id: "s3", title: "ผู้ป่วยได้รับยาปฏิชีวนะ", difficulty: "ขั้นสูง", patient: "หญิง อายุ 31 ปี", history: "มีไข้และสงสัยติดเชื้อ", orders: "ตรวจสอบประวัติแพ้ยาและให้ยาตามแผน", status: "ฉบับร่าง" },
    ],
  },
  results: {
    title: "ผลการเรียนรู้",
    description: "ตรวจสอบคะแนนก่อนเรียน หลังเรียน ผลการฝึกสถานการณ์ และความก้าวหน้าของนักศึกษา",
    singular: "ผลการเรียนรู้",
    searchPlaceholder: "ค้นหาชื่อนักศึกษาหรือรหัสนักศึกษา",
    readOnly: true,
    columns: [{ key: "student", label: "นักศึกษา" }, { key: "studentId", label: "รหัสนักศึกษา" }, { key: "pretest", label: "ก่อนเรียน" }, { key: "posttest", label: "หลังเรียน" }, { key: "simulation", label: "สถานการณ์จำลอง" }, { key: "progress", label: "ความก้าวหน้า" }],
    fields: [],
    initialRows: [
      { id: "r1", student: "กมลชนก ใจดี", studentId: "671234567-8", pretest: "60%", posttest: "90%", simulation: "ผ่าน · 88%", progress: "สำเร็จ 8/8 บท" },
      { id: "r2", student: "ณัฐวุฒิ แสงทอง", studentId: "671234568-6", pretest: "50%", posttest: "80%", simulation: "กำลังฝึก", progress: "สำเร็จ 5/8 บท" },
      { id: "r3", student: "พิมพ์ชนก วัฒนา", studentId: "671234569-4", pretest: "70%", posttest: "95%", simulation: "ผ่าน · 92%", progress: "สำเร็จ 8/8 บท" },
    ],
  },
};

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
}

export default function AdminManagementPage({ section }: { section: Section }) {
  const config = configurations[section];
  const storageKey = `medclue-admin-preview-${section}`;
  const [rows, setRows] = useState<Row[]>(config.initialRows);
  const [gate, setGate] = useState<"loading" | "ready" | "login" | "denied" | "error">("loading");
  const [demoMode, setDemoMode] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ทั้งหมด");
  const [editing, setEditing] = useState<Row | null>(null);
  const [viewing, setViewing] = useState<Row | null>(null);

  useEffect(() => {
    const preview = process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).get("preview") === "admin";
    if (preview) {
      setDemoMode(true);
      try {
        const saved = window.localStorage.getItem(storageKey);
        if (saved) setRows(JSON.parse(saved) as Row[]);
      } catch {
        window.localStorage.removeItem(storageKey);
      }
      setGate("ready");
      return;
    }

    let active = true;
    async function checkAdmin() {
      try {
        const supabase = createSupabaseClient();
        const { data: { user }, error } = await supabase.auth.getUser();
        if (!active) return;
        if (error) { setGate("error"); return; }
        if (!user) { setGate("login"); return; }
        const { data, error: profileError } = await supabase.from("users").select("account_type").eq("id", user.id).maybeSingle();
        if (!active) return;
        if (profileError) { setGate("error"); return; }
        const profile = data as unknown as { account_type: string } | null;
        setGate(profile?.account_type === "admin" ? "ready" : "denied");
      } catch {
        if (active) setGate("error");
      }
    }
    void checkAdmin();
    return () => { active = false; };
  }, [storageKey]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("th-TH");
    return rows.filter((row) => {
      const matchesSearch = !query || Object.values(row).some((value) => value.toLocaleLowerCase("th-TH").includes(query));
      const matchesStatus = statusFilter === "ทั้งหมด" || row.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  function saveRows(next: Row[]) {
    setRows(next);
    if (demoMode) window.localStorage.setItem(storageKey, JSON.stringify(next));
  }

  function saveForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const formData = new FormData(event.currentTarget);
    const row: Row = { id: editing.id };
    config.fields.forEach((field) => { row[field.key] = String(formData.get(field.key) ?? "").trim(); });
    if (section === "content" || section === "quizzes") row.updated = "วันนี้";
    saveRows(editing.id === "new" ? [{ ...row, id: createId() }, ...rows] : rows.map((item) => item.id === editing.id ? row : item));
    setEditing(null);
  }

  if (gate !== "ready") {
    const title = gate === "loading" ? "กำลังตรวจสอบสิทธิ์" : gate === "login" ? "กรุณาเข้าสู่ระบบ" : gate === "denied" ? "บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ" : "เชื่อมต่อระบบไม่สำเร็จ";
    return <main className="admin-gate"><section><p className="admin-kicker">MEDCLUE ADMINISTRATION</p><h1>{title}</h1><p>หน้าจัดการนี้เปิดสำหรับผู้ดูแลระบบเท่านั้น</p><Link className="admin-report-button" href="/login">ไปหน้าเข้าสู่ระบบ <span>→</span></Link></section></main>;
  }

  const publishedCount = rows.filter((row) => row.status === "เผยแพร่แล้ว" || row.status === "ใช้งาน").length;
  const statusOptions = ["ทั้งหมด", ...new Set(rows.map((row) => row.status).filter(Boolean))];

  return (
    <div className="admin-shell admin-shell-management">
      <AdminSidebar active={section} preview={demoMode} name={demoMode ? "admin lee" : "ผู้ดูแลระบบ"} jobTitle={demoMode ? "อาจารย์" : "Administrator"} />
      <main className="admin-main">
        <header className="admin-topbar">
          <div><span className="admin-breadcrumb">จัดการระบบ <b>/</b> {config.title}</span></div>
          <div className="admin-top-actions"><span className="admin-top-avatar">A</span></div>
        </header>
        <div className="admin-content admin-management-content">
          <section className="admin-welcome admin-management-welcome">
            <div><p className="admin-kicker">MEDCLUE ADMINISTRATION</p><h1>{config.title}</h1><p>{config.description}</p></div>
            {!config.readOnly && <button className="admin-primary-button" type="button" onClick={() => setEditing({ id: "new" })}><span>＋</span> เพิ่ม{config.singular}</button>}
          </section>


          <section className="admin-manage-stats" aria-label="สรุปข้อมูล">
            <article><span>รายการทั้งหมด</span><b>{rows.length.toLocaleString("th-TH")}</b><small>รายการในหน้านี้</small></article>
            <article><span>{config.readOnly ? "ผู้เรียนที่มีผล" : "เผยแพร่ / ใช้งาน"}</span><b>{(config.readOnly ? rows.length : publishedCount).toLocaleString("th-TH")}</b><small>{config.readOnly ? "ผลการเรียนรู้" : "รายการพร้อมใช้งาน"}</small></article>
            <article><span>ผลการค้นหา</span><b>{filteredRows.length.toLocaleString("th-TH")}</b><small>รายการที่แสดงอยู่</small></article>
          </section>

          <section className="admin-panel admin-manage-panel">
            <div className="admin-manage-toolbar">
              <label className="admin-search-field"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={config.searchPlaceholder} /></label>
              {statusOptions.length > 1 && <label className="admin-filter-field"><span>สถานะ</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>{statusOptions.map((status) => <option key={status}>{status}</option>)}</select></label>}
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table admin-manage-table">
                <thead><tr>{config.columns.map((column) => <th key={column.key}>{column.label}</th>)}<th className="admin-action-heading">จัดการ</th></tr></thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id}>
                      {config.columns.map((column) => <td key={column.key}>{column.key === "status" ? <span className={`admin-status-pill${row[column.key] === "ฉบับร่าง" || row[column.key] === "ระงับชั่วคราว" ? " muted" : ""}`}>{row[column.key]}</span> : row[column.key] || "—"}</td>)}
                      <td className="admin-row-actions">
                        {config.readOnly ? <button className="admin-action-button" type="button" onClick={() => setViewing(row)}>ดูรายละเอียด</button> : <><button className="admin-action-button" type="button" onClick={() => setEditing(row)}>แก้ไข</button><button className="admin-action-button danger" type="button" onClick={() => { if (window.confirm(`ต้องการลบ${config.singular}รายการนี้หรือไม่?`)) saveRows(rows.filter((item) => item.id !== row.id)); }}>ลบ</button></>}
                      </td>
                    </tr>
                  ))}
                  {filteredRows.length === 0 && <tr><td className="admin-empty-row" colSpan={config.columns.length + 1}>ไม่พบรายการที่ตรงกับการค้นหา</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="admin-manage-footnote">แสดง {filteredRows.length} จาก {rows.length} รายการ</div>
          </section>
        </div>
      </main>

      {editing && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
        <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title">
          <div className="admin-modal-heading"><div><p className="admin-kicker">MEDCLUE ADMIN</p><h2 id="admin-modal-title">{editing.id === "new" ? `เพิ่ม${config.singular}` : `แก้ไข${config.singular}`}</h2></div><button className="admin-modal-close" type="button" aria-label="ปิด" onClick={() => setEditing(null)}>×</button></div>
          <form onSubmit={saveForm}>
            <div className="admin-form-grid">{config.fields.map((field) => <label className={`admin-form-field${field.multiline ? " wide" : ""}`} key={field.key}><span>{field.label}</span>{field.options ? <select name={field.key} defaultValue={editing[field.key] || field.options[0]}>{field.options.map((option) => <option key={option}>{option}</option>)}</select> : field.multiline ? <textarea name={field.key} defaultValue={editing[field.key] || ""} placeholder={field.placeholder} rows={3} /> : <input name={field.key} defaultValue={editing[field.key] || ""} placeholder={field.placeholder} required={!field.multiline && !["faculty", "lessons", "updated", "dose", "warning"].includes(field.key)} />}</label>)}</div>
            <div className="admin-modal-actions"><button className="admin-secondary-button" type="button" onClick={() => setEditing(null)}>ยกเลิก</button><button className="admin-primary-button" type="submit">บันทึกข้อมูล</button></div>
          </form>
        </section>
      </div>}

      {viewing && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewing(null); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-result-title"><div className="admin-modal-heading"><div><p className="admin-kicker">LEARNING REPORT</p><h2 id="admin-result-title">ผลการเรียนรู้ของ {viewing.student}</h2></div><button className="admin-modal-close" type="button" aria-label="ปิด" onClick={() => setViewing(null)}>×</button></div><div className="admin-result-detail-grid">{config.columns.filter((column) => column.key !== "student").map((column) => <div key={column.key}><span>{column.label}</span><b>{viewing[column.key] || "—"}</b></div>)}</div><div className="admin-modal-actions"><button className="admin-primary-button" type="button" onClick={() => setViewing(null)}>ปิดรายละเอียด</button></div></section></div>}
    </div>
  );
}
