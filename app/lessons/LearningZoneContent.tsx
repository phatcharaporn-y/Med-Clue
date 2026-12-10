import Link from "next/link";

const learningCards = [
  {
    number: "01",
    title: "10Rs",
    subtitle: "of Medication Administration",
    description: "ทบทวนหลักการสำคัญในการให้ยาอย่างถูกต้องและปลอดภัย ก่อนเริ่มภารกิจจำลองสถานการณ์",
    href: "/10-rights",
    tone: "ten-rs",
  },
  {
    number: "02",
    title: "Drug Cards",
    subtitle: "Medication Knowledge",
    description: "ทบทวนข้อมูลสำคัญเกี่ยวกับยา เพื่อทำความเข้าใจรายละเอียดและข้อควรระวังก่อนเข้าสู่สถานการณ์",
    href: "/lessons/drug-card",
    tone: "drug-cards",
  },
];

export default function LearningZoneContent() {
  return (
    <main className="dashboard-content learning-content">
      <section className="learning-hero" aria-labelledby="learning-title">
        <div className="learning-intro">
          <Link className="learning-back" href="/">← ย้อนกลับ</Link>
          <h1 id="learning-title">LEARNING<br />ZONE</h1>
          <p className="learning-lead">เตรียมความรู้ก่อนเข้าสู่สถานการณ์จำลอง</p>
          <div className="learning-feature">
            <h2>แบบทดสอบก่อนเรียน</h2>
            <p>ทบทวนความเข้าใจเบื้องต้นเกี่ยวกับการให้ยาและหลักการ 10Rs ก่อนเข้าสู่เนื้อหาการเรียนรู้และการจำลองสถานการณ์</p>
            <Link className="learning-cta" href="/pre-test">เริ่มเลย <span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <div className="learning-visual" role="img" aria-label="อุปกรณ์และเครื่องมือทางการแพทย์สำหรับการเรียนรู้">
          <img src="/images/game/meddesk.png" alt="ถาดยาและอุปกรณ์ทางการแพทย์" />
        </div>
      </section>

      <section className="learning-card-grid" aria-label="หัวข้อการเรียนรู้">
        {learningCards.map((card) => (
          <Link className={`learning-card ${card.tone}`} href={card.href} key={card.number}>
            <span className="learning-card-number">{card.number}</span>
            <span className="learning-card-copy">
              <strong>{card.title}</strong>
              <b>{card.subtitle}</b>
              <span>{card.description}</span>
            </span>
            <span className="learning-card-arrow" aria-hidden="true">→</span>
          </Link>
        ))}
      </section>

    </main>
  );
}
