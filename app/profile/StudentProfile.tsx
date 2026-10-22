"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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

export default function StudentProfile() {
  const [profile, setProfile] = useState(sampleProfile);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("medclue-profile-preview");
      if (saved) setProfile({ ...sampleProfile, ...(JSON.parse(saved) as Partial<StudentProfileData>) });
    } catch {
      window.localStorage.removeItem("medclue-profile-preview");
    }
  }, []);

  return <DashboardShell page="other" title="หน้าหลัก">
    <main className="dashboard-content student-profile-content">
      <section className="student-profile-card">
        <div className="student-profile-avatar"><img src="/images/icon/nurse.png" alt="รูปโปรไฟล์" /></div>
        <h1>Profile</h1>
        <div className="student-profile-fields">
          <ProfileField label="ชื่อ-นามสกุล" value={profile.fullName} />
          <ProfileField label="อีเมล" value={profile.email} />
          <div className="student-profile-grid"><ProfileField label="รหัสนักศึกษา" value={profile.studentId} /><ProfileField label="คณะ" value={profile.faculty} /></div>
          <div className="student-profile-grid"><ProfileField label="ชั้นปี" value={profile.year} /><ProfileField label="เพศ" value={profile.gender} /></div>
          <ProfileField label="รหัสผ่าน" value="••••••••••••" />
        </div>
        <div className="student-profile-actions"><Link className="admin-primary-button" href="/profile/edit">แก้ไขข้อมูล</Link></div>
      </section>
    </main>
  </DashboardShell>;
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return <label className="student-profile-field"><span>{label}</span><input readOnly value={value.trim() || "—"} /></label>;
}
