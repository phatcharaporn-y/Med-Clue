"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

const principles = [
  { title: "Right Patient", short: "ตรวจสอบตัวผู้ป่วยให้ถูกคน", intro: "ตรวจสอบให้มั่นใจว่าผู้ป่วยได้รับยานั้นเป็นคนที่ถูกต้อง โดยใช้ข้อมูลอย่างน้อย 2 อย่าง เช่น ชื่อ-นามสกุล และ HN หรือวันเกิด ก่อนให้ยาทุกครั้ง", steps: ["สอบถามชื่อ-นามสกุลผู้ป่วยด้วยคำถามปลายเปิด ไม่ถามนำเพื่อให้ตอบตาม", "ตรวจสอบป้ายข้อมือ เอกสารประจำตัวผู้ป่วย และคำสั่งการรักษาให้ตรงกัน", "ระมัดระวังเป็นพิเศษเมื่อผู้ป่วยชื่อคล้ายกันหรืออยู่ในห้องเดียวกัน"] },
  { title: "Right Drug", short: "ตรวจสอบชื่อยาและฉลากยา", intro: "ตรวจสอบชนิดและชื่อยาให้ตรงกับคำสั่งการรักษา อ่านฉลากยาให้ครบก่อนเตรียมยาและก่อนให้ยา", steps: ["ตรวจสอบชื่อสามัญ ชื่อการค้า และรูปแบบของยา", "ดูวันหมดอายุ ลักษณะยา และความสมบูรณ์ของบรรจุภัณฑ์", "แยกยาที่มีชื่อหรือบรรจุภัณฑ์คล้ายกัน และตรวจสอบซ้ำเมื่อไม่แน่ใจ"] },
  { title: "Right Dose", short: "ตรวจสอบขนาดยาให้เหมาะสม", intro: "ตรวจสอบขนาดยาและการคำนวณให้ถูกต้องตามคำสั่งการรักษาและข้อมูลของผู้ป่วย", steps: ["ทบทวนขนาดยา หน่วย และวิธีคำนวณก่อนเตรียมยา", "ตรวจสอบการคำนวณซ้ำ โดยเฉพาะยาความเสี่ยงสูงหรือยาที่ต้องปรับตามน้ำหนัก", "หากขนาดยาผิดปกติหรือไม่ชัดเจน ให้สอบถามผู้สั่งใช้ยาก่อนดำเนินการ"] },
  { title: "Right Route", short: "ให้ยาผ่านทางที่ถูกต้อง", intro: "ตรวจสอบวิถีทางการให้ยาให้ตรงกับคำสั่งและรูปแบบของยา เพื่อให้ผู้ป่วยได้รับยาอย่างถูกวิธี", steps: ["ตรวจสอบวิถีทาง เช่น รับประทาน สูดพ่น ทาภายนอก หรือฉีด", "ตรวจดูว่ายาสามารถให้ผ่านวิถีทางนั้นได้หรือไม่", "อธิบายและจัดท่าผู้ป่วยให้เหมาะสมกับวิธีให้ยา"] },
  { title: "Right Time", short: "ให้ยาในเวลาที่เหมาะสม", intro: "ให้ยาตามเวลาและความถี่ที่กำหนด โดยพิจารณาเวลาที่ได้รับยาครั้งก่อนและเงื่อนไขที่เกี่ยวข้อง", steps: ["ตรวจสอบเวลา ความถี่ และความสัมพันธ์กับมื้ออาหาร", "ทบทวนประวัติการให้ยาครั้งล่าสุดเพื่อป้องกันการให้ยาซ้ำ", "บันทึกและรายงานเมื่อมีการเลื่อน งด หรือให้ยาไม่ตรงเวลา"] },
  { title: "Right Documentation", short: "บันทึกการให้ยาครบถ้วน", intro: "บันทึกข้อมูลการให้ยาอย่างถูกต้อง ทันเวลา และตรวจสอบย้อนหลังได้", steps: ["บันทึกชื่อยา ขนาดยา เวลา วิถีทาง และผู้ให้ยา", "ลงบันทึกหลังให้ยาจริง พร้อมระบุเหตุผลเมื่อไม่ได้ให้ยา", "บันทึกการตอบสนองหรือเหตุการณ์ที่ควรติดตาม"] },
  { title: "Right Reason", short: "ตรวจสอบเหตุผลและข้อบ่งใช้", intro: "ทำความเข้าใจเหตุผลหรือข้อบ่งใช้ของยา และตรวจสอบว่าตรงกับปัญหาสุขภาพของผู้ป่วย", steps: ["ทบทวนข้อบ่งใช้และเป้าหมายของการรักษา", "ตรวจสอบประวัติแพ้ยาและข้อควรระวังที่เกี่ยวข้อง", "ปรึกษาทีมรักษาหากพบข้อสงสัยหรือข้อมูลไม่สอดคล้องกัน"] },
  { title: "Right Response", short: "ติดตามผลหลังได้รับยา", intro: "ประเมินผลที่เกิดขึ้นหลังผู้ป่วยได้รับยา ทั้งผลการรักษาและอาการไม่พึงประสงค์", steps: ["ประเมินอาการหรือค่าที่เกี่ยวข้องก่อนและหลังให้ยา", "สังเกตอาการไม่พึงประสงค์และความเปลี่ยนแปลงของผู้ป่วย", "รายงานผลผิดปกติและบันทึกการตอบสนองตามแนวทางหน่วยงาน"] },
  { title: "Right Education", short: "ให้ข้อมูลและความรู้แก่ผู้ป่วย", intro: "ให้ข้อมูลที่จำเป็นเกี่ยวกับยา เพื่อให้ผู้ป่วยเข้าใจและมีส่วนร่วมในการดูแลตนเอง", steps: ["อธิบายชื่อยา วัตถุประสงค์ และวิธีใช้ด้วยภาษาที่เข้าใจง่าย", "แจ้งข้อควรระวังและอาการที่ควรแจ้งบุคลากร", "เปิดโอกาสให้ซักถามและตรวจสอบความเข้าใจกลับ"] },
  { title: "Right to Refuse", short: "เคารพสิทธิการปฏิเสธยา", intro: "เคารพสิทธิของผู้ป่วยในการตัดสินใจรับหรือปฏิเสธยา พร้อมให้ข้อมูลและประสานทีมรักษา", steps: ["รับฟังเหตุผลและสอบถามข้อกังวลของผู้ป่วยอย่างสุภาพ", "อธิบายประโยชน์และความเสี่ยงด้วยข้อมูลที่เหมาะสม", "บันทึกการปฏิเสธและแจ้งผู้เกี่ยวข้องตามแนวทาง"] },
];

function formatIndex(value: number) { return String(value + 1).padStart(2, "0"); }

export default function TenRightsExperience() {
  const [selected, setSelected] = useState(0);
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => principles.map((principle, index) => ({ ...principle, index })).filter((principle) => `${principle.title} ${principle.short}`.toLowerCase().includes(search.trim().toLowerCase())), [search]);
  const current = principles[selected];

  return (
    <main className="dashboard-content ten-rights-content">
      <div className="ten-rights-wrap">
        <Link className="ten-rights-back" href="/lessons">← ย้อนกลับ</Link>
        <div className="ten-rights-heading">
          <span>LEARNING ZONE</span>
          <h1>10Rs of Medication Administration</h1>
          <p>ทบทวนหลักการบริหารยาอย่างปลอดภัยทั้ง 10 ประการ ก่อนเริ่มสถานการณ์จำลอง</p>
        </div>

        <div className="ten-rights-layout">
          <section className="ten-rights-list-panel" aria-label="รายการหลักการ 10R">
            <div className="ten-rights-panel-heading">
              <small>แตะเพื่อดูข้อมูลรายละเอียด</small>
              <h2>10Rs of Medication Administration</h2>
            </div>
            <label className="ten-rights-search">
              <span aria-hidden="true">⌕</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาเรื่อง..." aria-label="ค้นหาหลักการ" />
            </label>
            <div className="ten-rights-list">
              {filtered.map((principle) => (
                <button key={principle.index} className={`ten-rights-list-item${selected === principle.index ? " selected" : ""}`} onClick={() => setSelected(principle.index)} aria-current={selected === principle.index ? "true" : undefined}>
                  <span className="ten-rights-list-number">{formatIndex(principle.index)}</span>
                  <span className="ten-rights-list-copy"><b>{principle.title}</b><small>{principle.short}</small></span>
                  <span className="ten-rights-chevron" aria-hidden="true">›</span>
                </button>
              ))}
              {filtered.length === 0 && <p className="ten-rights-empty">ไม่พบหลักการที่ค้นหา</p>}
            </div>
          </section>

          <section className="ten-rights-detail-card" aria-live="polite">
            <div className="ten-rights-count">{formatIndex(selected)} / 10</div>
            <h2><span>{selected + 1}. Right </span><em>{current.title.replace("Right ", "")}</em></h2>
            <div className="ten-rights-image-placeholder" role="img" aria-label="พื้นที่สำหรับใส่ภาพประกอบหลักการ" />
            <article className="ten-rights-info-card">
              <h3>หลักการ</h3>
              <p>{current.intro}</p>
            </article>
            <article className="ten-rights-info-card ten-rights-practice">
              <h3>วิธีนำไปปฏิบัติ</h3>
              <ul>{current.steps.map((step) => <li key={step}>{step}</li>)}</ul>
            </article>
            <div className="ten-rights-bottom">
              <div className="ten-rights-dots" aria-label={`หลักการที่ ${selected + 1} จาก 10`}>
                {principles.map((principle, index) => <button key={principle.title} className={index === selected ? "active" : ""} onClick={() => setSelected(index)} aria-label={`ไปยังหลักการที่ ${index + 1}`} />)}
              </div>
              <div className="ten-rights-controls">
                <button className="ten-rights-prev" onClick={() => setSelected((selected + principles.length - 1) % principles.length)}>← ก่อนหน้า</button>
                <button className="ten-rights-next" onClick={() => setSelected((selected + 1) % principles.length)}>ต่อไป <span aria-hidden="true">→</span></button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
