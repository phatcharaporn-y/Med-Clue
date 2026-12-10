"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import AdminSidebar from "../../../components/AdminSidebar";
import { createSupabaseClient } from "../../../lib/supabase";

type LessonKey = "medications" | "rights";
type LessonItem = {
  id: string;
  name: string;
  description: string;
  detail: string;
  category?: string;
  genericName?: string;
  tradeName?: string;
  drugClass?: string;
  dosageForm?: string;
  mechanism?: string;
  dose?: string;
  route?: string;
  time?: string;
  indication?: string;
  contraindications?: string;
  sideEffects?: string;
  lookAlikeSoundAlike?: string;
  nursingPreAssessment?: string;
  nursingPostAssessment?: string;
  actionAlert?: string;
};

const medicationFields = [
  { group: "ข้อมูลพื้นฐาน", key: "name", label: "ชื่อยาที่แสดงบนการ์ด", placeholder: "เช่น Salbutamol" },
  { group: "ข้อมูลพื้นฐาน", key: "genericName", label: "Generic Name", placeholder: "ชื่อสามัญของยา" },
  { group: "ข้อมูลพื้นฐาน", key: "tradeName", label: "Trade Name", placeholder: "ชื่อการค้า" },
  { group: "ข้อมูลพื้นฐาน", key: "category", label: "หมวดหมู่ยา", placeholder: "เช่น ยาขยายหลอดลม" },
  { group: "ข้อมูลพื้นฐาน", key: "description", label: "คำอธิบายสั้น (Quick Memory)", placeholder: "สรุปสั้น ๆ สำหรับรายการยา", multiline: true },
  { group: "ข้อมูลยา", key: "drugClass", label: "Drug Class", placeholder: "กลุ่มยาและฤทธิ์ของยา" },
  { group: "ข้อมูลยา", key: "dosageForm", label: "Dosage Form", placeholder: "รูปแบบยา เช่น ยาเม็ด / nebule" },
  { group: "ข้อมูลยา", key: "mechanism", label: "กลไกการออกฤทธิ์", placeholder: "อธิบายกลไกการออกฤทธิ์", multiline: true },
  { group: "วิธีใช้ยา", key: "dose", label: "Dose", placeholder: "ขนาดยาและหน่วย" },
  { group: "วิธีใช้ยา", key: "route", label: "Route", placeholder: "วิธีให้ยา เช่น Inhalation via nebulizer" },
  { group: "วิธีใช้ยา", key: "time", label: "Time", placeholder: "เวลา/ความถี่ เช่น PRN หรือทุก 4–6 ชั่วโมง" },
  { group: "ข้อบ่งใช้และความปลอดภัย", key: "indication", label: "ข้อบ่งใช้ (Indication)", placeholder: "ข้อบ่งใช้และภาวะที่ใช้ยา", multiline: true },
  { group: "ข้อบ่งใช้และความปลอดภัย", key: "contraindications", label: "Contraindications", placeholder: "ข้อห้ามใช้และประวัติแพ้ยา", multiline: true },
  { group: "ข้อบ่งใช้และความปลอดภัย", key: "sideEffects", label: "Side Effects", placeholder: "อาการไม่พึงประสงค์และผลข้างเคียง", multiline: true },
  { group: "ข้อบ่งใช้และความปลอดภัย", key: "lookAlikeSoundAlike", label: "Look-alike / Sound-alike", placeholder: "ยาชื่อหรือบรรจุภัณฑ์คล้ายกันที่ควรระวัง", multiline: true },
  { group: "ข้อบ่งใช้และความปลอดภัย", key: "detail", label: "ข้อควรระวังเพิ่มเติม", placeholder: "ข้อมูลสำคัญอื่นที่ควรรู้", multiline: true },
  { group: "Nursing Care", key: "nursingPreAssessment", label: "Pre-assessment (ก่อนให้ยา)", placeholder: "สิ่งที่ต้องประเมินก่อนให้ยา", multiline: true },
  { group: "Nursing Care", key: "nursingPostAssessment", label: "Post-assessment (หลังให้ยา)", placeholder: "สิ่งที่ต้องติดตามหลังให้ยา", multiline: true },
  { group: "Nursing Care", key: "actionAlert", label: "Action / Alert", placeholder: "เกณฑ์เฝ้าระวังและการดำเนินการเมื่อพบความผิดปกติ", multiline: true },
];

const salbutamolSample: LessonItem = {
  id: "salbutamol",
  name: "Salbutamol",
  genericName: "Salbutamol (Albuterol)",
  tradeName: "Ventolin®",
  category: "ยาขยายหลอดลม",
  drugClass: "Short-acting beta-2 agonist (SABA) - bronchodilator",
  dosageForm: "สารละลายพ่นละอองฝอย (nebule)",
  mechanism: "กระตุ้นตัวรับ beta-2 ที่กล้ามเนื้อเรียบของหลอดลม ทำให้หลอดลมคลายตัว",
  dose: "2.5–5 มก./dose",
  route: "Inhalation via nebulizer",
  time: "PRN หรือทุก 4–6 ชั่วโมง",
  description: "ยาขยายหลอดลมชนิดออกฤทธิ์สั้น ใช้สูดพ่น",
  detail: "",
  indication: "บรรเทาอาการหลอดลมหดเกร็ง เช่น Asthma และ COPD",
  contraindications: "แพ้ยาในกลุ่ม salbutamol",
  sideEffects: "",
  lookAlikeSoundAlike: "",
  nursingPreAssessment: "",
  nursingPostAssessment: "",
  actionAlert: "",
};

const startingMedications: LessonItem[] = [
  { id: "med-1", name: "พาราเซตามอล", description: "Paracetamol · ยาบรรเทาปวดและลดไข้", detail: "ตรวจสอบขนาดยารวมต่อวันและประวัติการใช้ยา", category: "ยาแก้ปวด" },
  { id: "med-2", name: "อะม็อกซีซิลลิน", description: "Amoxicillin · ยาปฏิชีวนะ", detail: "สอบถามประวัติแพ้ยาเพนิซิลลินก่อนให้ยา", category: "ยาปฏิชีวนะ" },
  { id: "med-3", name: "อินซูลิน Regular", description: "Regular insulin · ยาควบคุมระดับน้ำตาล", detail: "ตรวจสอบระดับน้ำตาล ชนิดยา และขนาดยาตามแผนการรักษา", category: "ฮอร์โมน" },
];

const startingRights: LessonItem[] = [
  { id: "r-1", name: "Right patient", description: "ให้ยาถูกคน", detail: "ตรวจสอบตัวบ่งชี้ผู้ป่วยอย่างน้อย 2 อย่างก่อนให้ยา" },
  { id: "r-2", name: "Right medication", description: "ให้ยาถูกชนิด", detail: "ตรวจสอบชื่อยา ฉลากยา และคำสั่งการรักษาให้ตรงกัน" },
  { id: "r-3", name: "Right dose", description: "ให้ยาถูกขนาด", detail: "คำนวณและตรวจสอบขนาดยาให้เหมาะสมกับผู้ป่วย" },
  { id: "r-4", name: "Right route", description: "ให้ยาถูกทาง", detail: "ตรวจสอบวิถีทางให้ยาตามคำสั่งและรูปแบบของยา" },
  { id: "r-5", name: "Right time", description: "ให้ยาถูกเวลา", detail: "ตรวจสอบเวลา ความถี่ และระยะห่างของการให้ยา" },
  { id: "r-6", name: "Right documentation", description: "บันทึกถูกต้อง", detail: "บันทึกการให้ยา เวลา และข้อมูลที่เกี่ยวข้องหลังให้ยา" },
  { id: "r-7", name: "Right reason", description: "มีเหตุผลถูกต้อง", detail: "ตรวจสอบข้อบ่งใช้และความเหมาะสมของยากับอาการ" },
  { id: "r-8", name: "Right response", description: "ติดตามผลถูกต้อง", detail: "ประเมินผลการรักษาและอาการไม่พึงประสงค์หลังให้ยา" },
  { id: "r-9", name: "Right education", description: "ให้ข้อมูลถูกต้อง", detail: "อธิบายวัตถุประสงค์ วิธีใช้ และข้อควรระวังแก่ผู้ป่วย" },
  { id: "r-10", name: "Right to refuse", description: "เคารพสิทธิการปฏิเสธ", detail: "รับฟังเหตุผล อธิบายข้อมูล และบันทึกเมื่อผู้ป่วยปฏิเสธยา" },
];

const text = {
  title: "จัดการบทเรียน",
  subtitle: "จัดระเบียบเนื้อหาการเรียนรู้ด้านการบริหารยา",
};

function createItemId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
}

function MedicationEditFields({ editing }: { editing: LessonItem }) {
  return <div className="medication-edit-grid">
    {medicationFields.map((field, index) => <div className="medication-edit-field-wrap" key={field.key}>
      {(index === 0 || medicationFields[index - 1].group !== field.group) && <h3 className="medication-edit-section-title">{field.group}</h3>}
      <label className={`admin-form-field${field.multiline ? " wide" : ""}`}>
        <span>{field.label}</span>
        {field.multiline
          ? <textarea name={field.key} defaultValue={(editing as Record<string, string>)[field.key] ?? ""} placeholder={field.placeholder} rows={3} />
          : <input name={field.key} defaultValue={(editing as Record<string, string>)[field.key] ?? ""} placeholder={field.placeholder} required={field.key === "name"} />}
      </label>
    </div>)}
  </div>;
}

export default function LearningContentManagement() {
  const [gate, setGate] = useState<"loading" | "ready" | "login" | "denied" | "error">("loading");
  const [preview, setPreview] = useState(false);
  const [activeLesson, setActiveLesson] = useState<LessonKey>("medications");
  const [medications, setMedications] = useState([salbutamolSample, ...startingMedications]);
  const [rights, setRights] = useState(startingRights);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<LessonItem | null>(null);

  useEffect(() => {
    const isPreview = process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).get("preview") === "admin";
    if (isPreview) {
      setPreview(true);
      try {
        const savedMedications = window.localStorage.getItem("medclue-content-medications");
        const savedRights = window.localStorage.getItem("medclue-content-rights");
        if (savedMedications) setMedications(JSON.parse(savedMedications) as LessonItem[]);
        if (savedRights) setRights(JSON.parse(savedRights) as LessonItem[]);
      } catch {
        window.localStorage.removeItem("medclue-content-medications");
        window.localStorage.removeItem("medclue-content-rights");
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
  }, []);

  const activeItems = activeLesson === "medications" ? medications : rights;
  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("th-TH");
    if (!query) return activeItems;
    return activeItems.filter((item) => Object.values(item).some((value) => String(value ?? "").toLocaleLowerCase("th-TH").includes(query)));
  }, [activeItems, search]);

  function persist(items: LessonItem[]) {
    if (activeLesson === "medications") {
      setMedications(items);
      if (preview) window.localStorage.setItem("medclue-content-medications", JSON.stringify(items));
    } else {
      setRights(items);
      if (preview) window.localStorage.setItem("medclue-content-rights", JSON.stringify(items));
    }
  }

  function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    const item: LessonItem = {
      id: editing.id,
      name: String(form.get("name") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      detail: String(form.get("detail") ?? "").trim(),
      ...(activeLesson === "medications" ? { category: String(form.get("category") ?? "").trim() } : {}),
    };
    if (activeLesson === "medications") {
      medicationFields.forEach((field) => {
        item[field.key as keyof LessonItem] = String(form.get(field.key) ?? "").trim();
      });
    }
    persist(editing.id === "new" ? [{ ...item, id: createItemId() }, ...activeItems] : activeItems.map((existing) => existing.id === editing.id ? item : existing));
    setEditing(null);
  }

  if (gate !== "ready") {
    const title = gate === "loading" ? "กำลังตรวจสอบสิทธิ์" : gate === "login" ? "กรุณาเข้าสู่ระบบ" : gate === "denied" ? "บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ" : "เชื่อมต่อระบบไม่สำเร็จ";
    return <main className="admin-gate"><section><p className="admin-kicker">MEDCLUE ADMINISTRATION</p><h1>{title}</h1><p>หน้าจัดการบทเรียนเปิดสำหรับผู้ดูแลระบบเท่านั้น</p><Link className="admin-report-button" href="/login">ไปหน้าเข้าสู่ระบบ <span>→</span></Link></section></main>;
  }

  return (
    <div className="admin-shell admin-shell-management">
      <AdminSidebar active="content" preview={preview} name={preview ? "admin lee" : "ผู้ดูแลระบบ"} jobTitle={preview ? "อาจารย์" : "Administrator"} />
      <main className="admin-main">
        <header className="admin-topbar"><div><span className="admin-breadcrumb">จัดการระบบ <b>/</b> จัดการบทเรียน</span></div><span className="admin-top-avatar">A</span></header>
        <div className="admin-content admin-content-management">
          <section className="admin-welcome admin-welcome-management">
            <div><p className="admin-kicker">MEDCLUE LEARNING CONTENT</p><h1>{text.title}</h1><p>{text.subtitle}</p></div>
          </section>


          <section className="lesson-choice-grid" aria-label="เลือกหมวดบทเรียน">
            <button type="button" className={`lesson-choice-card medication${activeLesson === "medications" ? " selected" : ""}`} onClick={() => { setActiveLesson("medications"); setSearch(""); }}>
              <span className="lesson-choice-main"><b>ข้อมูลยา</b><small>รายละเอียดการใช้ยา ขนาดยา วิธีให้ยา และข้อควรระวัง</small></span>
              <span className="lesson-choice-count"><b>{medications.length}</b><small>รายการ</small></span>
              <span className="lesson-choice-arrow">→</span>
            </button>
            <button type="button" className={`lesson-choice-card rights${activeLesson === "rights" ? " selected" : ""}`} onClick={() => { setActiveLesson("rights"); setSearch(""); }}>
              <span className="lesson-choice-main"><b>หลัก 10 R</b><small>หลักความปลอดภัยในการบริหารยา 10 ประการ</small></span>
              <span className="lesson-choice-count"><b>{rights.length}</b><small>หลักการ</small></span>
              <span className="lesson-choice-arrow">→</span>
            </button>
          </section>

          <section className="admin-panel lesson-items-panel">
            <div className="lesson-items-heading">
              <div><p className="admin-kicker">{activeLesson === "medications" ? "MEDICATION LIBRARY" : "MEDICATION SAFETY"}</p><h2>{activeLesson === "medications" ? "ข้อมูลยา" : "หลัก 10 R"}</h2><p>{activeLesson === "medications" ? "เพิ่มและดูแลข้อมูลยาที่ใช้ประกอบบทเรียน" : "แก้ไขหรือลบเนื้อหาแต่ละหลักการ · ไม่สามารถเพิ่มหลักการใหม่"}</p></div>
              {activeLesson === "medications" && <button type="button" className="admin-primary-button" onClick={() => setEditing({ id: "new", name: "", description: "", detail: "", ...Object.fromEntries(medicationFields.map((field) => [field.key, ""])) })}><span>＋</span> เพิ่มข้อมูลยา</button>}
            </div>
            <div className="lesson-items-toolbar"><label className="admin-search-field"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={activeLesson === "medications" ? "ค้นหาชื่อยา กลุ่มยา หรือรายละเอียด" : "ค้นหาหลักการ 10 R"} /></label><span className="lesson-count-label">{visibleItems.length} จาก {activeItems.length} รายการ</span></div>

            {activeLesson === "medications" ? (
              <div className="medication-learning-list">
                {visibleItems.map((item) => <article className="medication-learning-card" key={item.id}>
                  <div className="medication-learning-mark">{item.name.slice(0, 1)}</div>
                  <div className="medication-learning-info"><div className="medication-learning-title"><h3>{item.name}</h3><span>{item.drugClass || item.category || "ไม่ระบุกลุ่มยา"}</span></div><p>{item.genericName || item.description}</p><small><b>Dosage Form</b> {item.dosageForm || "—"}　<b>Dose</b> {item.dose || "—"}</small></div>
                  <div className="lesson-item-actions"><button className="admin-action-button" type="button" onClick={() => setEditing(item)}>แก้ไข</button><button className="admin-action-button danger" type="button" onClick={() => { if (window.confirm(`ต้องการลบข้อมูลยา “${item.name}” หรือไม่?`)) persist(activeItems.filter((entry) => entry.id !== item.id)); }}>ลบ</button></div>
                </article>)}
                {visibleItems.length === 0 && <p className="lesson-empty-state">ไม่พบข้อมูลยาที่ค้นหา</p>}
              </div>
            ) : (
              <div className="ten-r-grid">
                {visibleItems.map((item) => <article className="ten-r-card" key={item.id}>
                  <span className="ten-r-number">{String(activeItems.indexOf(item) + 1).padStart(2, "0")}</span>
                  <div className="ten-r-copy"><h3>{item.name}</h3><b>{item.description}</b><p>{item.detail}</p></div>
                  <div className="lesson-item-actions"><button className="admin-action-button" type="button" onClick={() => setEditing(item)}>แก้ไข</button><button className="admin-action-button danger" type="button" onClick={() => { if (window.confirm(`ต้องการลบเนื้อหา “${item.name}” หรือไม่?`)) persist(activeItems.filter((entry) => entry.id !== item.id)); }}>ลบ</button></div>
                </article>)}
                {visibleItems.length === 0 && <p className="lesson-empty-state">ไม่พบหลักการที่ค้นหา</p>}
              </div>
            )}
          </section>
        </div>
      </main>

      {editing && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}><section className="admin-modal lesson-edit-modal" role="dialog" aria-modal="true" aria-labelledby="lesson-edit-title">
        <div className="admin-modal-heading"><div><p className="admin-kicker">{activeLesson === "medications" ? "MEDICATION DETAILS" : "10R PRINCIPLE"}</p><h2 id="lesson-edit-title">{editing.id === "new" ? "เพิ่มข้อมูลยา" : activeLesson === "medications" ? "แก้ไขข้อมูลยา" : "แก้ไขหลักการ 10 R"}</h2></div><button className="admin-modal-close" type="button" aria-label="ปิด" onClick={() => setEditing(null)}>×</button></div>
        <form onSubmit={saveItem}>
          {activeLesson === "medications" ? <MedicationEditFields editing={editing} /> : <div className="admin-form-grid">
            <label className="admin-form-field"><span>ชื่อหลักการ</span><input name="name" defaultValue={editing.name} required /></label>
            <label className="admin-form-field wide"><span>คำอธิบายหลักการ</span><textarea name="description" defaultValue={editing.description} rows={2} required /></label>
            <label className="admin-form-field wide"><span>รายละเอียดสำหรับการเรียนรู้</span><textarea name="detail" defaultValue={editing.detail} rows={3} required /></label>
          </div>}
          <div className="admin-modal-actions"><button className="admin-secondary-button" type="button" onClick={() => setEditing(null)}>ยกเลิก</button><button className="admin-primary-button" type="submit">บันทึกข้อมูล</button></div>
        </form>
      </section></div>}
    </div>
  );
}
