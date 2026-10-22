import Link from "next/link";
import DashboardShell from "../../components/DashboardShell";

export default async function PostTestPage({
  searchParams,
}: {
  searchParams: Promise<{ score?: string; total?: string }>;
}) {
  const params = await searchParams;
  const parsedTotal = Number.parseInt(params.total ?? "10", 10);
  const total = Number.isFinite(parsedTotal) && parsedTotal > 0 ? Math.min(parsedTotal, 10) : 10;
  const parsedScore = Number.parseInt(params.score ?? "0", 10);
  const score = Number.isFinite(parsedScore) ? Math.max(0, Math.min(parsedScore, total)) : 0;
  const percentage = Math.round((score / total) * 100);
  const message = percentage >= 80 ? "ยอดเยี่ยม! คุณมีพื้นฐานที่แน่นมาก" : percentage >= 50 ? "ทำได้ดี! ยังมีบางเรื่องให้ทบทวนเพิ่มเติม" : "เริ่มต้นได้ดี ลองทบทวนเนื้อหาแล้วทำอีกครั้งนะ";

  return (
    <DashboardShell page="other" title="ผลแบบทดสอบ">
      <main className="dashboard-content quiz-content result-content">
        <div className="quiz-heading">
          <div>
            <span className="quiz-kicker">MEDCLUE · YOUR RESULT</span>
            <h1>สรุปผลแบบทดสอบ</h1>
            <p>ผลการทำแบบทดสอบก่อนเรียนของคุณ</p>
          </div>
          <Link className="quiz-back-link" href="/lessons">← กลับไปโซนเรียนรู้</Link>
        </div>

        <section className="result-card" aria-labelledby="result-title">
          <span className="quiz-kicker">PRE-TEST COMPLETE</span>
          <h2 id="result-title">{message}</h2>
          <p className="result-subtitle">ทุกคำตอบคืออีกก้าวของการเรียนรู้เรื่องการให้ยาอย่างปลอดภัย</p>
          <div className="result-score"><strong>{score}</strong><span> / {total}</span></div>
          <div className="result-progress" role="progressbar" aria-label="คะแนนแบบทดสอบ" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${percentage}%` }} />
          </div>
          <div className="result-stats">
            <div><strong>{percentage}%</strong><span>คะแนนรวม</span></div>
            <div><strong>{score}</strong><span>ตอบถูก</span></div>
            <div><strong>{total - score}</strong><span>ควรทบทวน</span></div>
          </div>
          <div className="result-actions">
            <Link className="quiz-submit-button" href="/pre-test">ทำแบบทดสอบอีกครั้ง <span aria-hidden="true">↻</span></Link>
            <Link className="result-secondary-link" href="/lessons">ไปยังบทเรียน <span aria-hidden="true">→</span></Link>
          </div>
        </section>
      </main>
    </DashboardShell>
  );
}
