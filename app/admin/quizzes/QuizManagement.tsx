"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import AdminSidebar from "../../../components/AdminSidebar";
import { createSupabaseClient } from "../../../lib/supabase";

type Question = {
  prompt: string;
  choices: [string, string, string, string];
  answer: string;
};
type QuizSet = {
  id: string;
  title: string;
  stage: "ก่อนเรียน" | "หลังเรียน";
  updated: string;
  status: "เผยแพร่แล้ว" | "ฉบับร่าง";
  questions: Question[];
};

const sampleQuestions: Question[] = [
  { prompt: "ก่อนให้ยาควรตรวจสอบสิ่งใดเป็นอันดับแรก?", choices: ["ชื่อผู้ป่วย", "สีของยา", "เวลาเยี่ยม", "เลขห้อง"], answer: "ก" },
  { prompt: "หลัก Right Drug เน้นการตรวจสอบเรื่องใด?", choices: ["ผู้ป่วยที่ถูกต้อง", "ชนิดยาที่ถูกต้อง", "เวลาที่ถูกต้อง", "เอกสารที่ถูกต้อง"], answer: "ข" },
  { prompt: "การตรวจสอบขนาดยาควรทำอย่างไร?", choices: ["คาดคะเนจากขนาดยาเดิม", "ตรวจสอบขนาดและหน่วยตามคำสั่ง", "สอบถามผู้ป่วยเท่านั้น", "ให้ตามความสะดวก"], answer: "ข" },
  { prompt: "Right Route หมายถึงข้อใด?", choices: ["ให้ยาถูกเวลา", "ให้ยาถูกขนาด", "ให้ยาผ่านทางที่ถูกต้อง", "บันทึกยาถูกต้อง"], answer: "ค" },
  { prompt: "หากพบคำสั่งยาไม่ชัดเจน ควรทำอย่างไร?", choices: ["งดยาโดยไม่แจ้งใคร", "สอบถามผู้สั่งใช้ยาก่อนให้ยา", "เลือกขนาดยาเอง", "ให้ยาตามครั้งก่อน"], answer: "ข" },
  { prompt: "ควรบันทึกการให้ยาเมื่อใด?", choices: ["ก่อนเตรียมยา", "หลังให้ยาจริง", "ตอนสิ้นเดือน", "เมื่อมีคนสอบถาม"], answer: "ข" },
  { prompt: "การติดตามผลหลังให้ยาสอดคล้องกับ Right ใด?", choices: ["Right Response", "Right Route", "Right Time", "Right Drug"], answer: "ก" },
  { prompt: "ข้อมูลใดควรให้แก่ผู้ป่วยเกี่ยวกับยา?", choices: ["ชื่อและวิธีใช้ยา", "ชื่อผู้ผลิตเท่านั้น", "ราคายาเท่านั้น", "ข้อมูลที่ไม่เกี่ยวกับการใช้ยา"], answer: "ก" },
  { prompt: "เมื่อผู้ป่วยปฏิเสธยา ควรปฏิบัติอย่างไร?", choices: ["บังคับให้รับยา", "รับฟังเหตุผลและแจ้งทีมรักษา", "ซ่อนยาในอาหาร", "ไม่ต้องบันทึก"], answer: "ข" },
  { prompt: "การใช้ข้อมูลอย่างน้อย 2 อย่างเพื่อยืนยันตัวผู้ป่วยช่วยเรื่องใด?", choices: ["ลดความผิดพลาดในการให้ยาผิดคน", "ลดเวลาในการบันทึก", "เลือกขนาดยาแทนคำสั่ง", "เปลี่ยนวิถีทางให้ยา"], answer: "ก" },
];

const initialSets: QuizSet[] = [
  { id: "pre-1", title: "ข้อสอบก่อนเรียนชุดที่ 1", stage: "ก่อนเรียน", updated: "21 ต.ค. 2569", status: "เผยแพร่แล้ว", questions: sampleQuestions.map((question) => ({ ...question, choices: [...question.choices] as Question["choices"] })) },
  { id: "post-1", title: "ข้อสอบหลังเรียนชุดที่ 1", stage: "หลังเรียน", updated: "20 ต.ค. 2569", status: "เผยแพร่แล้ว", questions: sampleQuestions.map((question) => ({ ...question, choices: [...question.choices] as Question["choices"] })) },
];

const storageKey = "medclue-admin-preview-quizzes";
const choiceLetters = ["ก", "ข", "ค", "ง"] as const;
const newQuestion = (): Question => ({ prompt: "", choices: ["", "", "", ""], answer: "ก" });

export default function QuizManagement() {
  const [sets, setSets] = useState<QuizSet[]>(initialSets);
  const [gate, setGate] = useState<"loading" | "ready" | "login" | "denied" | "error">("loading");
  const [preview, setPreview] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ทั้งหมด");
  const [editing, setEditing] = useState<QuizSet | null>(null);

  useEffect(() => {
    const isPreview = process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).get("preview") === "admin";
    if (isPreview) {
      setPreview(true);
      try {
        const saved = window.localStorage.getItem(storageKey);
        if (saved) setSets(JSON.parse(saved) as QuizSet[]);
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
        const profile = data as { account_type?: string } | null;
        setGate(profile?.account_type === "admin" ? "ready" : "denied");
      } catch {
        if (active) setGate("error");
      }
    }
    void checkAdmin();
    return () => { active = false; };
  }, []);

  const filteredSets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("th-TH");
    return sets.filter((set) => (!query || `${set.title} ${set.stage}`.toLocaleLowerCase("th-TH").includes(query)) && (statusFilter === "ทั้งหมด" || set.status === statusFilter));
  }, [sets, search, statusFilter]);

  function saveSets(next: QuizSet[]) {
    setSets(next);
    if (preview) window.localStorage.setItem(storageKey, JSON.stringify(next));
  }

  function toggleStatus(set: QuizSet) {
    const status = set.status === "เผยแพร่แล้ว" ? "ฉบับร่าง" : "เผยแพร่แล้ว";
    saveSets(sets.map((item) => item.id === set.id ? { ...item, status } : item));
  }

  function saveQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    const stage = String(form.get("stage")) as QuizSet["stage"];
    const questions = editing.questions.map((_, index) => ({
      prompt: String(form.get(`q${index + 1}-prompt`) ?? "").trim(),
      choices: choiceLetters.map((_, choiceIndex) => String(form.get(`q${index + 1}-choice-${choiceIndex}`) ?? "").trim()) as Question["choices"],
      answer: String(form.get(`q${index + 1}-answer`) ?? "ก"),
    }));
    const nextQuiz: QuizSet = {
      id: editing.id,
      title: String(form.get("title") ?? "").trim() || `ข้อสอบ${stage}ชุดที่ 1`,
      stage,
      updated: new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }),
      status: String(form.get("status")) as QuizSet["status"],
      questions,
    };
    saveSets(editing.id === "new" ? [...sets, nextQuiz] : sets.map((set) => set.id === editing.id ? nextQuiz : set));
    setEditing(null);
  }

  if (gate !== "ready") {
    const title = gate === "loading" ? "กำลังตรวจสอบสิทธิ์" : gate === "login" ? "กรุณาเข้าสู่ระบบ" : gate === "denied" ? "บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ" : "เชื่อมต่อระบบไม่สำเร็จ";
    return <main className="admin-gate"><section><p className="admin-kicker">MEDCLUE ADMINISTRATION</p><h1>{title}</h1><p>หน้าจัดการแบบทดสอบเปิดสำหรับผู้ดูแลระบบเท่านั้น</p><Link className="admin-report-button" href="/login">ไปหน้าเข้าสู่ระบบ <span>→</span></Link></section></main>;
  }

  const publishedCount = sets.filter((set) => set.status === "เผยแพร่แล้ว").length;
  const pretestCount = sets.filter((set) => set.stage === "ก่อนเรียน").length;
  const posttestCount = sets.filter((set) => set.stage === "หลังเรียน").length;

  return (
    <div className="admin-shell admin-shell-management">
      <AdminSidebar active="quizzes" preview={preview} name={preview ? "admin lee" : "ผู้ดูแลระบบ"} jobTitle={preview ? "อาจารย์" : "Administrator"} />
      <main className="admin-main">
        <header className="admin-topbar"><div><span className="admin-breadcrumb">จัดการระบบ <b>/</b> จัดการแบบทดสอบ</span></div><div className="admin-top-actions"><span className="admin-top-avatar">A</span></div></header>
        <div className="admin-content admin-management-content admin-quiz-content">
          <section className="admin-welcome admin-management-welcome">
            <div><p className="admin-kicker">MEDCLUE ADMINISTRATION</p><h1>จัดการแบบทดสอบ</h1><p>จัดการชุดข้อสอบก่อนเรียนและหลังเรียน ชุดละ 10 ข้อ</p></div>
            <button className="admin-primary-button" type="button" onClick={() => setEditing({ id: "new", title: "ข้อสอบก่อนเรียนชุดที่ 2", stage: "ก่อนเรียน", updated: "วันนี้", status: "ฉบับร่าง", questions: Array.from({ length: 10 }, newQuestion) })}><span>＋</span> เพิ่มชุดข้อสอบ</button>
          </section>

          <section className="admin-manage-stats admin-quiz-stats" aria-label="สรุปชุดข้อสอบ">
            <article><span>ชุดข้อสอบทั้งหมด</span><b>{sets.length}</b><small>ชุดก่อนเรียนและหลังเรียน</small></article>
            <article><span>เผยแพร่แล้ว</span><b>{publishedCount}</b><small>พร้อมให้นักศึกษาใช้งาน</small></article>
            <article><span>ชุดข้อสอบก่อนเรียน</span><b>{pretestCount}</b><small>ชุด</small></article>
            <article><span>ชุดข้อสอบหลังเรียน</span><b>{posttestCount}</b><small>ชุด</small></article>
          </section>

          <section className="admin-panel admin-manage-panel">
            <div className="admin-manage-toolbar">
              <label className="admin-search-field"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาชุดข้อสอบ" /></label>
              <label className="admin-filter-field"><span>สถานะ</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>ทั้งหมด</option><option>เผยแพร่แล้ว</option><option>ฉบับร่าง</option></select></label>
            </div>
            <div className="admin-table-wrap"><table className="admin-table admin-manage-table"><thead><tr><th>ชุดแบบทดสอบ</th><th>ช่วงการทดสอบ</th><th>แก้ไขล่าสุด</th><th>สถานะ</th><th className="admin-action-heading">จัดการ</th></tr></thead>
              <tbody>{filteredSets.map((set) => <tr key={set.id}><td><b>{set.title}</b></td><td>{set.stage}</td><td>{set.updated}</td><td><button className={`admin-status-pill admin-status-clickable${set.status === "ฉบับร่าง" ? " muted" : ""}`} type="button" onClick={() => toggleStatus(set)} aria-label={`เปลี่ยนสถานะ ${set.title}`}>{set.status}</button></td><td className="admin-row-actions"><button className="admin-action-button" type="button" onClick={() => setEditing({ ...set, questions: set.questions.map((question) => ({ ...question, choices: [...question.choices] as Question["choices"] })) })}>แก้ไข</button></td></tr>)}
                {!filteredSets.length && <tr><td className="admin-empty-row" colSpan={5}>ไม่พบชุดข้อสอบ</td></tr>}</tbody>
            </table></div>
            <div className="admin-manage-footnote">แสดง {filteredSets.length} จาก {sets.length} ชุดข้อสอบ</div>
          </section>
        </div>
      </main>

      {editing && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
        <section className="admin-modal admin-quiz-modal" role="dialog" aria-modal="true" aria-labelledby="quiz-modal-title">
          <div className="admin-modal-heading"><div><p className="admin-kicker">MEDCLUE ADMIN</p><h2 id="quiz-modal-title">{editing.id === "new" ? "เพิ่มชุดข้อสอบ" : "แก้ไขชุดข้อสอบ"}</h2></div><button className="admin-modal-close" type="button" aria-label="ปิด" onClick={() => setEditing(null)}>×</button></div>
          <form onSubmit={saveQuiz}>
            <div className="admin-form-grid admin-quiz-meta-grid">
              <label className="admin-form-field"><span>ชื่อชุดข้อสอบ</span><input name="title" defaultValue={editing.title} placeholder="ข้อสอบก่อนเรียนชุดที่ 1" required /></label>
              <label className="admin-form-field"><span>ช่วงการทดสอบ</span><select name="stage" defaultValue={editing.stage}><option>ก่อนเรียน</option><option>หลังเรียน</option></select></label>
              <label className="admin-form-field"><span>สถานะ</span><select name="status" defaultValue={editing.status}><option>เผยแพร่แล้ว</option><option>ฉบับร่าง</option></select></label>
            </div>
            <div className="admin-quiz-question-list">
              {Array.from({ length: 10 }, (_, index) => {
                const question = editing.questions[index] ?? newQuestion();
                return <fieldset className="admin-quiz-question" key={index}><legend>ข้อที่ {index + 1}</legend>
                  <label className="admin-form-field admin-quiz-prompt"><span>คำถาม</span><textarea name={`q${index + 1}-prompt`} defaultValue={question.prompt} placeholder={`พิมพ์คำถามข้อที่ ${index + 1}`} rows={2} required /></label>
                  <div className="admin-quiz-choices">{question.choices.map((choice, choiceIndex) => <label className="admin-form-field" key={choiceIndex}><span>ตัวเลือก {choiceLetters[choiceIndex]}</span><input name={`q${index + 1}-choice-${choiceIndex}`} defaultValue={choice} placeholder={`ตัวเลือก ${choiceLetters[choiceIndex]}`} required /></label>)}</div>
                  <label className="admin-form-field admin-quiz-answer"><span>เฉลย</span><select name={`q${index + 1}-answer`} defaultValue={question.answer}>{choiceLetters.map((letter) => <option key={letter}>{letter}</option>)}</select></label>
                </fieldset>;
              })}
            </div>
            <div className="admin-modal-actions"><button className="admin-secondary-button" type="button" onClick={() => setEditing(null)}>ยกเลิก</button><button className="admin-primary-button" type="submit">บันทึกชุดข้อสอบ</button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}
