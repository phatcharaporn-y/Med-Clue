"use client";

import Link from "next/link";
import { useState } from "react";

type Drug = {
  id: string;
  name: string;
  subtitle: string;
  code: string;
  drugClass: string;
  form: string;
  route: string;
  summary: string;
  indication: string;
  nursingPoint: string;
};

const drugs: Drug[] = [
  {
    id: "salbutamol", name: "Salbutamol", subtitle: "Salbutamol (Albuterol)", code: "MC-01",
    drugClass: "Short-acting beta-2 agonist (SABA) - bronchodilator", form: "สารละลายพ่นละอองฝอย (nebule)", route: "Inhalation via nebulizer",
    summary: "ยาขยายหลอดลมชนิดออกฤทธิ์สั้น ใช้สูดพ่น", indication: "บรรเทาอาการหลอดลมหดเกร็ง เช่น โรคหอบหืดและ COPD", nursingPoint: "ติดตามชีพจร อาการใจสั่น มือสั่น และการตอบสนองหลังพ่นยา",
  },
  {
    id: "furosemide", name: "Furosemide", subtitle: "Furosemide", code: "MC-02",
    drugClass: "Loop diuretic", form: "ยาฉีด", route: "Intravenous or intramuscular (ตามแผนการรักษา)",
    summary: "ยาขับปัสสาวะ ใช้ลดภาวะบวมน้ำ", indication: "ภาวะบวมน้ำจากหัวใจล้มเหลว ตับแข็ง หรือโรคไต และใช้เป็นยาเสริมในภาวะปอดบวมน้ำเฉียบพลัน", nursingPoint: "ติดตามความดัน ปริมาณปัสสาวะ การทำงานของไต และสมดุลน้ำกับอิเล็กโทรไลต์",
  },
  {
    id: "regular-insulin", name: "Regular insulin (RI SC)", subtitle: "Regular insulin (RI)", code: "MC-03",
    drugClass: "Short-acting human insulin", form: "Regular insulin injection", route: "Subcutaneous หรือ intravenous ตามผลิตภัณฑ์และแผนการรักษา",
    summary: "อินซูลินออกฤทธิ์สั้น ช่วยควบคุมระดับน้ำตาลในเลือด", indication: "ใช้ควบคุมระดับน้ำตาลในผู้ป่วยเบาหวานตามแผนการรักษา", nursingPoint: "ตรวจระดับน้ำตาล ยืนยันชนิดและความเข้มข้นของอินซูลิน และเฝ้าระวังน้ำตาลต่ำ",
  },
  {
    id: "nicardipine", name: "Nicardipine", subtitle: "Nicardipine hydrochloride", code: "MC-04",
    drugClass: "Calcium channel blocker", form: "สารละลายยาฉีด/ยาหยดเข้าหลอดเลือดดำ", route: "Intravenous infusion",
    summary: "ยาลดความดันโลหิตชนิดหยดเข้าหลอดเลือดดำ", indication: "รักษาความดันโลหิตสูงระยะสั้นเมื่อไม่สามารถให้ยาทางปากได้", nursingPoint: "ติดตามความดันและชีพจรอย่างใกล้ชิด และให้ยาตามอัตราที่กำหนด",
  },
  {
    id: "enoxaparin", name: "Enoxaparin", subtitle: "Enoxaparin sodium", code: "MC-05",
    drugClass: "Low-molecular-weight heparin (LMWH)", form: "ยาฉีด", route: "Subcutaneous; บางข้อบ่งใช้อาจใช้ intravenous ตามฉลากยา",
    summary: "ยาต้านการแข็งตัวของเลือดกลุ่ม LMWH", indication: "ป้องกันหรือรักษาภาวะลิ่มเลือดอุดตันหลอดเลือดดำตามข้อบ่งใช้", nursingPoint: "ประเมินเลือดออก รอยช้ำ และเกล็ดเลือด ระวังการใช้ร่วมกับยาที่เพิ่มความเสี่ยงเลือดออก",
  },
  {
    id: "norepinephrine", name: "Norepinephrine", subtitle: "Norepinephrine", code: "MC-06",
    drugClass: "Catecholamine vasopressor", form: "ยาฉีดเข้มข้น ต้องเจือจางตามฉลากยา", route: "Intravenous infusion",
    summary: "ยากระตุ้นหลอดเลือดเพื่อพยุงความดันโลหิต", indication: "ฟื้นฟูความดันโลหิตในภาวะความดันต่ำเฉียบพลัน", nursingPoint: "ประเมินภาวะพร่องปริมาตรเลือดก่อนเริ่มยา และติดตามความดันกับการไหลเวียนส่วนปลาย",
  },
  {
    id: "adrenaline", name: "Adrenaline (Epinephrine)", subtitle: "Epinephrine", code: "MC-07",
    drugClass: "Non-selective alpha- and beta-adrenergic agonist", form: "ยาฉีด (ความเข้มข้นแตกต่างตามผลิตภัณฑ์)", route: "IM/SC หรือ route อื่นตามข้อบ่งใช้และผลิตภัณฑ์",
    summary: "ยากระตุ้นตัวรับ alpha และ beta ใช้ในภาวะฉุกเฉิน", indication: "รักษาอาการแพ้ชนิดรุนแรง รวมถึง anaphylaxis; ข้อบ่งใช้อื่นขึ้นกับผลิตภัณฑ์", nursingPoint: "ตรวจสอบข้อบ่งใช้ ความเข้มข้น และ route ให้ตรงกัน พร้อมติดตามชีพจรและความดัน",
  },
  {
    id: "dexamethasone", name: "Dexamethasone", subtitle: "Dexamethasone sodium phosphate", code: "MC-08",
    drugClass: "Glucocorticoid (corticosteroid)", form: "Dexamethasone sodium phosphate injection", route: "Intravenous or intramuscular เมื่อให้ยาทางปากไม่ได้",
    summary: "ยากลุ่ม corticosteroid ลดการอักเสบและปรับการตอบสนองของภูมิคุ้มกัน", indication: "ใช้ในภาวะที่ตอบสนองต่อ corticosteroid ตามข้อบ่งใช้ของผลิตภัณฑ์", nursingPoint: "ติดตามระดับน้ำตาล สัญญาณการติดเชื้อ และผลข้างเคียงตามระยะเวลาการรักษา",
  },
  {
    id: "chlorpheniramine", name: "Chlorpheniramine", subtitle: "Chlorpheniramine maleate", code: "MC-09",
    drugClass: "First-generation H1 antihistamine", form: "ยาเม็ดหรือยาฉีด ขึ้นกับผลิตภัณฑ์", route: "รับประทาน หรือ IM/IV/SC สำหรับผลิตภัณฑ์ชนิดฉีด",
    summary: "ยาแก้แพ้กลุ่ม H1 ใช้บรรเทาอาการแพ้", indication: "บรรเทาอาการจากภูมิแพ้ตามข้อบ่งใช้ของผลิตภัณฑ์", nursingPoint: "เฝ้าระวังง่วงซึม เวียนศีรษะ และผลต่อการทำกิจกรรมที่ต้องใช้ความตื่นตัว",
  },
];

const salbutamolDetails = [
  ["Generic Name", "Salbutamol (Albuterol)"],
  ["Trade Name", "Ventolin®"],
  ["Drug Class", "Short-acting beta-2 agonist (SABA) - bronchodilator"],
  ["Dosage Form", "สารละลายพ่นละอองฝอย (nebule)"],
  ["กลไกการออกฤทธิ์", "ออกฤทธิ์กระตุ้นตัวรับ beta-2 ที่กล้ามเนื้อเรียบของหลอดลม ทำให้หลอดลมคลายตัว"],
  ["Dose", "2.5–5 มก./dose"],
  ["Route", "Inhalation via nebulizer"],
  ["Time", "PRN หรือทุก 4–6 ชม."],
];

function VialIllustration() {
  return (
    <svg className="drug-vial-illustration" viewBox="0 0 300 220" role="img" aria-label="ภาพประกอบขวดยาสำหรับการ์ดยา">
      {[28, 78, 128, 178, 228].map((x, index) => (
        <g key={x} transform={`translate(${x} ${index % 2 ? 8 : 0})`}>
          <rect x="7" y="13" width="26" height="29" rx="4" fill="#e9f1ff" stroke="#fff" strokeWidth="3" />
          <rect x="12" y="4" width="16" height="13" rx="3" fill="#cbdcf8" stroke="#fff" strokeWidth="2" />
          <path d="M8 42h24l5 15v108a8 8 0 0 1-8 8H11a8 8 0 0 1-8-8V57z" fill="#f8fbff" stroke="#dce8fa" strokeWidth="3" />
          <rect x="5" y="77" width="30" height="7" rx="3" fill={index % 2 ? "#36b7e9" : "#1686dc"} />
          <rect x="10" y="91" width="20" height="45" rx="3" fill="#fff" />
          <path d="M14 98h12M14 104h12M14 110h12M14 116h12" stroke="#7d8ba0" strokeWidth="2" />
          <path d="M13 145h14" stroke="#b9c9df" strokeWidth="3" />
        </g>
      ))}
    </svg>
  );
}

function DrugCardFront({ drug }: { drug: Drug }) {
  return (
    <span className="generated-drug-face">
      <span className="generated-card-top"><b>MED CLUE</b><small>{drug.code}</small></span>
      <VialIllustration />
      <span className="generated-card-info">
        <strong>{drug.name}</strong>
        <small>{drug.subtitle}</small>
        <span><b>Drug Class</b>{drug.drugClass}</span>
        <span><b>Route</b>{drug.route}</span>
      </span>
    </span>
  );
}

export default function DrugCardExperience() {
  const [selectedId, setSelectedId] = useState<string | null>("salbutamol");
  const [search, setSearch] = useState("");
  const [flipped, setFlipped] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const selectedDrug = drugs.find((drug) => drug.id === selectedId) ?? null;
  const isSalbutamol = selectedDrug?.id === "salbutamol";
  const filteredDrugs = drugs.filter((drug) =>
    `${drug.name} ${drug.subtitle}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  function selectDrug(drug: Drug) {
    setSelectedId(drug.id);
    setFlipped(false);
  }

  return (
    <main className="dashboard-content drug-card-page">
      <Link className="drug-back" href="/lessons">← ย้อนกลับ</Link>
      <header className="drug-page-heading">
        <span className="drug-page-logo"><img src="/images/drugs/flash-card.png" alt="MedClue Flash Card" /></span>
        <div>
          <span className="drug-kicker">LEARNING ZONE</span>
          <h1>Drug Card</h1>
          <p>เลือกยาเพื่อทบทวนข้อมูลสำคัญก่อนเข้าสู่ Simulation</p>
        </div>
      </header>

      <div className="drug-workspace">
        <aside className="medicine-deck" aria-label="รายการยา">
          <span className="deck-kicker">MEDICINE DECK</span>
          <h2>เลือกยา</h2>
          <label className="drug-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="ค้นหายา..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="ค้นหายา"
            />
          </label>
          <div className="medicine-list">
            {filteredDrugs.map((drug) => (
              <button
                className={`medicine-row${selectedId === drug.id ? " selected" : ""}`}
                key={drug.id}
                type="button"
                onClick={() => selectDrug(drug)}
                aria-pressed={selectedId === drug.id}
              >
                <span className="medicine-marker">
                  <span className="medicine-number">{String(drugs.indexOf(drug) + 1).padStart(2, "0")}</span>
                  <span className="medicine-initial">{drug.name.charAt(0)}</span>
                </span>
                <span className="medicine-name"><strong>{drug.name}</strong><small>{drug.subtitle}</small></span>
                <span className="medicine-chevron" aria-hidden="true">›</span>
              </button>
            ))}
            {filteredDrugs.length === 0 && <p className="drug-no-results">ไม่พบรายการยาที่ค้นหา</p>}
          </div>
        </aside>

        <section className="drug-card-column" aria-label="การ์ดยา">
          <div className="drug-card-caption">
            <span>{selectedDrug ? "↔ แตะการ์ดเพื่อพลิกดูข้อมูล" : "เลือกยาเพื่อแสดงข้อมูล"}</span>
            <span>{String(selectedDrug ? drugs.indexOf(selectedDrug) + 1 : 1).padStart(2, "0")} / {String(drugs.length).padStart(2, "0")}</span>
          </div>
          <div className={`drug-card-stage${selectedDrug ? " has-selection" : ""}`}>
            {selectedDrug && (
              <button
                className={`drug-flip-button${flipped ? " is-flipped" : ""}`}
                type="button"
                onClick={() => setFlipped((current) => !current)}
                aria-label={flipped ? "พลิกกลับไปด้านหน้าการ์ด" : "พลิกการ์ดเพื่อดูข้อมูลสรุป"}
              >
                <span className="drug-flip-inner">
                  <span className="drug-face drug-face-front">
                    {isSalbutamol ? <img src="/images/drugs/salbutamol-front.png" alt="ด้านหน้าการ์ด Salbutamol" /> : <DrugCardFront drug={selectedDrug} />}
                  </span>
                  <span className="drug-face drug-face-back">
                    {isSalbutamol ? <img src="/images/drugs/salbutamol-back.png" alt="ด้านหลังการ์ด Salbutamol" /> : (
                      <span className="generated-drug-back">
                        <b>{selectedDrug.name}</b>
                        <span>{selectedDrug.drugClass}</span>
                        <small>{selectedDrug.indication}</small>
                        <small>{selectedDrug.nursingPoint}</small>
                      </span>
                    )}
                  </span>
                </span>
              </button>
            )}
          </div>
        </section>

        <aside className="drug-quick-column" aria-label="ข้อมูลยาแบบย่อ">
          <div className="quick-heading"><span>อ่านข้อมูลแบบย่อ</span><small>QUICK MEMORY</small></div>
          {selectedDrug && (
            <button className="quick-memory-card" type="button" onClick={() => setDetailsOpen(true)}>
              <strong>{selectedDrug.name}</strong>
              <span>{selectedDrug.summary}</span>
              <span className="quick-open">อ่านรายละเอียด <b>›</b></span>
            </button>
          )}
        </aside>
      </div>

      {detailsOpen && selectedDrug && (
        <div className="drug-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDetailsOpen(false);
        }}>
          <section className="drug-detail-modal" role="dialog" aria-modal="true" aria-labelledby="drug-modal-title">
            <button className="drug-modal-close" type="button" onClick={() => setDetailsOpen(false)} aria-label="ปิดรายละเอียด">×</button>
            <header className="drug-modal-header">
              {isSalbutamol ? <img src="/images/drugs/salbutamol-front.png" alt="" /> : <VialIllustration />}
              <div><h2 id="drug-modal-title">{selectedDrug.name}</h2><p>{selectedDrug.subtitle}</p></div>
            </header>
            <section className="drug-detail-section">
              <h3>ข้อมูลยา</h3>
              <dl className="drug-facts">
                {(isSalbutamol ? salbutamolDetails : [
                  ["Generic Name", selectedDrug.subtitle],
                  ["Drug Class", selectedDrug.drugClass],
                  ["Dosage Form", selectedDrug.form],
                  ["Route", selectedDrug.route],
                ]).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              </dl>
            </section>
            <section className="drug-detail-section">
              <h3>ข้อบ่งใช้ (Indication)</h3>
              <p>{isSalbutamol ? "บรรเทาอาการของโรคหอบหืด (Asthma) ภาวะปอดอุดกั้นเรื้อรัง (COPD) และภาวะอื่น ๆ ที่มีหลอดลมหดเกร็ง/ตีบร่วมด้วย" : selectedDrug.indication}</p>
            </section>
            <section className="drug-detail-section">
              <h3>ข้อควรติดตาม</h3>
              <p>{isSalbutamol ? "ติดตามชีพจร อาการใจสั่น มือสั่น และการตอบสนองหลังพ่นยา" : selectedDrug.nursingPoint}</p>
            </section>
            {isSalbutamol && <>
              <section className="drug-detail-section">
                <h3>Contraindications &amp; Side Effects</h3>
                <div className="drug-detail-columns">
                  <div><h4>Contraindications</h4><p>แพ้ยาในกลุ่ม salbutamol</p></div>
                  <div><h4>Side Effects</h4><p>ใจสั่น (Palpitations), หัวใจเต้นเร็ว (Tachycardia), มือสั่น (Tremor), ปวดศีรษะ และภาวะโพแทสเซียมต่ำ (Hypokalemia)</p></div>
                </div>
              </section>
              <section className="drug-detail-section">
                <h3>Look-alike / Sound-alike</h3>
                <p>Ipratropium (Atrovent)</p>
              </section>
              <section className="drug-detail-section">
                <h3>Nursing Care</h3>
                <div className="drug-nursing-grid">
                  <div><h4>Pre-Assessment (ก่อนให้ยา)</h4><p>ประเมินการหายใจและฟังเสียงปอด (เช่น wheezing) บันทึกชีพจรและ SpO₂ ก่อนให้ยา</p></div>
                  <div><h4>Post-Assessment (หลังให้ยา)</h4><p>ประเมินการหายใจซ้ำ สังเกตอาการใจสั่น มือสั่น และติดตาม SpO₂</p></div>
                  <div><h4>Action / Alert</h4><p>หาก HR &gt; 120 bpm หรือมีอาการเจ็บหน้าอก ให้หยุดยาและรายงานพยาบาล/แพทย์</p></div>
                </div>
              </section>
            </>}
          </section>
        </div>
      )}
    </main>
  );
}
