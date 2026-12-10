"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseClient } from "../../lib/supabase";

type Mode = "login" | "register" | "forgot" | "reset";

const copy: Record<Mode, { eyebrow: string; title: string; description: string; submit: string }> = {
  login: {
    eyebrow: "ยินดีต้อนรับกลับ",
    title: "เข้าสู่ระบบ",
    description: "ลงชื่อเข้าใช้เพื่อเรียนรู้และทำภารกิจต่อ",
    submit: "เข้าสู่ระบบ",
  },
  register: {
    eyebrow: "เริ่มต้นใช้งาน MedClue",
    title: "สร้างบัญชีของคุณ",
    description: "สมัครสมาชิกเพื่อบันทึกความคืบหน้าและผลการเรียนรู้",
    submit: "สมัครสมาชิก",
  },
  forgot: {
    eyebrow: "กู้คืนบัญชี",
    title: "ลืมรหัสผ่าน?",
    description: "กรอกอีเมลที่ใช้สมัคร เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้",
    submit: "ส่งลิงก์รีเซ็ตรหัสผ่าน",
  },
  reset: {
    eyebrow: "ตั้งค่าบัญชีใหม่",
    title: "ตั้งรหัสผ่านใหม่",
    description: "ตั้งรหัสผ่านใหม่เพื่อกลับเข้าใช้งานบัญชี MedClue",
    submit: "บันทึกรหัสผ่านใหม่",
  },
};

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const labels = copy[mode];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    try {
      if (mode === "register" && password !== String(form.get("confirmPassword") ?? "")) {
        throw new Error("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
      }
      const supabase = createSupabaseClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/");
        router.refresh();
      } else if (mode === "register") {
        const studentId = String(form.get("studentId") ?? "").trim().toUpperCase();
        const fullName = String(form.get("fullName") ?? "").trim();
        const faculty = String(form.get("faculty") ?? "").trim();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
            data: { student_id: studentId, full_name: fullName, faculty: faculty || null },
          },
        });
        if (error) throw error;
        setMessage({
          text: data.session
            ? "สมัครสมาชิกสำเร็จ กำลังพาไปยังหน้าหลัก…"
            : "สมัครสมาชิกสำเร็จ กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชี ก่อนเข้าสู่ระบบ",
          error: false,
        });
        if (data.session) {
          router.push("/");
          router.refresh();
        }
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage({ text: "ส่งลิงก์รีเซ็ตรหัสผ่านแล้ว กรุณาตรวจสอบกล่องจดหมายของคุณ", error: false });
      } else {
        const confirmation = String(form.get("confirmPassword") ?? "");
        if (password !== confirmation) throw new Error("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMessage({ text: "เปลี่ยนรหัสผ่านสำเร็จแล้ว คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้", error: false });
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : "เกิดข้อผิดพลาด กรุณาลองอีกครั้ง";
      setMessage({ text, error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" aria-hidden="true" />
      <div className="auth-decoration auth-decoration-two" aria-hidden="true" />
      <Link className="auth-brand" href="/" aria-label="MedClue หน้าหลัก">
        <span>Med<span>Clue</span></span>
      </Link>

      <section className={`auth-card auth-card-${mode}`}>
        <p className="auth-eyebrow">{labels.eyebrow}</p>
        <h1>{labels.title}</h1>
        <p className="auth-description">{labels.description}</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <>
              <label className="auth-field">
                <span>รหัสนักศึกษา</span>
                <input name="studentId" type="text" placeholder="เช่น 67XXXXXXX-X" pattern="\d{2}\d{7}-\d" title="กรุณากรอกรหัสนักศึกษาในรูปแบบ 67XXXXXXX-X" autoComplete="off" required />
              </label>
              <label className="auth-field">
                <span>ชื่อ-นามสกุล</span>
                <input name="fullName" type="text" placeholder="ชื่อ นามสกุล" autoComplete="name" required />
              </label>
            </>
          )}

          <label className="auth-field">
            <span>อีเมล</span>
            <input name="email" type="email" placeholder="name@example.com" autoComplete="email" required />
          </label>

          {mode === "register" && (
            <label className="auth-field">
              <span>คณะที่เรียน <small>(ไม่จำเป็น)</small></span>
              <input name="faculty" type="text" placeholder="เช่น คณะพยาบาลศาสตร์" autoComplete="organization" />
            </label>
          )}

          {mode !== "forgot" && (
            <label className="auth-field">
              <span>{mode === "reset" ? "รหัสผ่านใหม่" : "รหัสผ่าน"}</span>
              <input name="password" type="password" placeholder={mode === "login" ? "กรอกรหัสผ่าน" : "อย่างน้อย 6 ตัวอักษร"} minLength={mode === "login" ? undefined : 6} autoComplete={mode === "login" ? "current-password" : "new-password"} required />
            </label>
          )}

          {(mode === "register" || mode === "reset") && (
            <label className="auth-field">
              <span>{mode === "register" ? "ยืนยันรหัสผ่าน" : "ยืนยันรหัสผ่านใหม่"}</span>
              <input name="confirmPassword" type="password" placeholder="กรอกรหัสผ่านอีกครั้ง" minLength={6} autoComplete="new-password" required />
            </label>
          )}

          {mode === "login" && <div className="auth-forgot"><Link href="/forgot-password">ลืมรหัสผ่าน?</Link></div>}

          {message && <p className={`auth-message ${message.error ? "is-error" : "is-success"}`} role="status">{message.text}</p>}

          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? "กำลังดำเนินการ…" : labels.submit}
            {!busy && <span aria-hidden="true">→</span>}
          </button>
        </form>

        <p className="auth-switch">
          {mode === "login" ? <>ยังไม่มีบัญชี? <Link href="/register">สมัครสมาชิก</Link></> : null}
          {mode === "register" ? <>มีบัญชีอยู่แล้ว? <Link href="/login">เข้าสู่ระบบ</Link></> : null}
          {mode === "forgot" || mode === "reset" ? <Link href="/login">← กลับไปหน้าเข้าสู่ระบบ</Link> : null}
        </p>
      </section>
      <p className="auth-footer">MedClue · พื้นที่เรียนรู้สำหรับนักศึกษาพยาบาล</p>
    </main>
  );
}
