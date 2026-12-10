"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import DashboardShell from "../../components/DashboardShell";
import type { StudentProfileData } from "./profile-types";

const sampleProfile: StudentProfileData = {
  userId: "sample-user",
  fullName: "พัชพร อยู่ดีมี",
  email: "dooraidee@gmail.com",
  studentId: "67XXXXXXXX-X",
  faculty: "คณะพยาบาล",
  year: "2",
  gender: "ชาย",
};

export default function StudentProfileEdit() {
  const router = useRouter();
  const [profile, setProfile] = useState(sampleProfile);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("medclue-profile-preview");
      if (raw) setProfile({ ...sampleProfile, ...(JSON.parse(raw) as Partial<StudentProfileData>) });
    } catch {
      window.localStorage.removeItem("medclue-profile-preview");
    }
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const updated: StudentProfileData = {
      ...profile,
      fullName: String(form.get("fullName") ?? "").trim(),
      studentId: String(form.get("studentId") ?? "").trim(),
      faculty: String(form.get("faculty") ?? "").trim(),
      year: String(form.get("year") ?? ""),
      gender: String(form.get("gender") ?? ""),
    };
    window.localStorage.setItem("medclue-profile-preview", JSON.stringify(updated));
    setSaved(true);
    router.push("/profile");
  }

  return <DashboardShell page="other" title="หน้าหลัก">
    <main className="dashboard-content student-profile-content">
      <section className="student-profile-card student-profile-edit-card">
        <div className="student-profile-avatar"><img src="/images/icon/nurse.png" alt="รูปโปรไฟล์" /></div>
        <h1>แก้ไข Profile</h1>
        <form className="student-profile-fields" onSubmit={save}>
          <label className="student-profile-field"><span>ชื่อ-นามสกุล</span><input name="fullName" required defaultValue={profile.fullName} /></label>
          <label className="student-profile-field"><span>อีเมล</span><input readOnly value={profile.email} /></label>
          <div className="student-profile-grid">
            <label className="student-profile-field"><span>รหัสนักศึกษา</span><input name="studentId" required defaultValue={profile.studentId} /></label>
            <label className="student-profile-field"><span>คณะ</span><input name="faculty" defaultValue={profile.faculty} /></label>
          </div>
          <div className="student-profile-grid">
            <label className="student-profile-field"><span>ชั้นปี</span><select name="year" defaultValue={profile.year}><option value="">เลือกชั้นปี</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
            <label className="student-profile-field"><span>เพศ</span><select name="gender" defaultValue={profile.gender}><option value="">เลือกเพศ</option><option value="หญิง">หญิง</option><option value="ชาย">ชาย</option><option value="ไม่ระบุ">ไม่ระบุ</option></select></label>
          </div>
          <label className="student-profile-field"><span>รหัสผ่านใหม่</span><input name="password" type="password" autoComplete="new-password" minLength={6} placeholder="ตัวอย่างหน้าจอเท่านั้น" /></label>
          <label className="student-profile-field"><span>ยืนยันรหัสผ่านใหม่</span><input name="confirmPassword" type="password" autoComplete="new-password" minLength={6} /></label>
          {saved && <p className="student-profile-message" role="status">บันทึกข้อมูลตัวอย่างแล้ว</p>}
          <p className="student-profile-preview-note">โหมด UI: ข้อมูลที่แก้ไขจะเก็บไว้ในเบราว์เซอร์นี้เท่านั้น</p>
          <div className="student-profile-actions"><Link className="admin-secondary-button" href="/profile">ยกเลิก</Link><button className="admin-primary-button" type="submit">บันทึกข้อมูล</button></div>
        </form>
      </section>
    </main>
  </DashboardShell>;
}
