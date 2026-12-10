"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { recordLearningActivity } from "../../lib/learning-activity";

const questions = [
  {
    prompt: "ก่อนให้ยา พยาบาลควรตรวจสอบข้อมูลใดเป็นอันดับแรก?",
    options: ["ชื่อผู้ป่วยและตัวระบุอย่างน้อย 2 รายการ", "สีของยาที่เตรียมไว้", "เวลาที่ญาติมาเยี่ยม", "หมายเลขเตียงเพียงอย่างเดียว"],
    answer: 0,
  },
  {
    prompt: "หลัก Right Medication หมายถึงข้อใด?",
    options: ["ให้ยาตามเวลาที่สะดวก", "ตรวจสอบว่าเป็นยาที่ถูกต้องตามแผนการรักษา", "เลือกยาจากสีบรรจุภัณฑ์", "ให้ยาชนิดเดิมกับผู้ป่วยทุกคน"],
    answer: 1,
  },
  {
    prompt: "หากผู้ป่วยปฏิเสธการรับยา ควรทำอย่างไร?",
    options: ["ซ่อนยาไว้ในอาหาร", "บันทึกว่าได้รับยาแล้ว", "รับฟังเหตุผล ให้ข้อมูล และบันทึกตามจริง", "ให้ญาติบังคับให้รับยา"],
    answer: 2,
  },
  {
    prompt: "ข้อใดเป็นการตรวจสอบ Right Dose?",
    options: ["ตรวจขนาดยากับคำสั่งการรักษาและการคำนวณ", "เลือกขนาดยาตามความคุ้นเคย", "ใช้ขนาดเดียวกับผู้ป่วยเตียงข้างกัน", "ปรับขนาดยาเองเมื่อผู้ป่วยง่วง"],
    answer: 0,
  },
  {
    prompt: "เมื่อพบประวัติแพ้ยาที่ตรงกับยาซึ่งกำลังจะให้ ควรทำอย่างไร?",
    options: ["ให้ยาครึ่งหนึ่งก่อน", "หยุดขั้นตอนและตรวจสอบกับผู้สั่งยาหรือเภสัชกร", "ถามผู้ป่วยหลังให้ยา", "เปลี่ยนเป็นยาอื่นเอง"],
    answer: 1,
  },
  {
    prompt: "Right Route ช่วยยืนยันเรื่องใด?",
    options: ["ผู้ป่วยได้รับยาผ่านช่องทางที่ถูกต้อง", "ยาอยู่ในภาชนะที่สวยงาม", "ผู้ป่วยรับประทานยาได้เร็ว", "ยาถูกเก็บไว้ใกล้เตียง"],
    answer: 0,
  },
  {
    prompt: "หลังให้ยา พยาบาลควรบันทึกข้อมูลเมื่อใด?",
    options: ["ก่อนเตรียมยา", "หลังให้ยาทันทีตามแนวทางของหน่วยงาน", "เมื่อจบเวรเท่านั้น", "บันทึกเฉพาะยาที่มีราคาแพง"],
    answer: 1,
  },
  {
    prompt: "ก่อนให้ยาครั้งแรก ควรให้ข้อมูลผู้ป่วยเกี่ยวกับเรื่องใด?",
    options: ["ชื่อยา วัตถุประสงค์ และข้อควรสังเกตที่สำคัญ", "ราคายาจากทุกบริษัท", "ประวัติผู้ป่วยรายอื่น", "ข้อมูลที่ไม่เกี่ยวกับการรักษา"],
    answer: 0,
  },
  {
    prompt: "หากพบคำสั่งยาไม่ชัดเจน ควรทำอย่างไร?",
    options: ["คาดเดาจากคำสั่งครั้งก่อน", "สอบถามเพื่อยืนยันก่อนให้ยา", "ข้ามขั้นตอนการตรวจสอบ", "ให้ผู้ป่วยเลือกขนาดยาเอง"],
    answer: 1,
  },
  {
    prompt: "การประเมินหลังให้ยามีจุดประสงค์หลักเพื่ออะไร?",
    options: ["ตรวจผลการรักษาและอาการไม่พึงประสงค์", "ลดเวลาการบันทึก", "ยืนยันว่าผู้ป่วยชอบรสชาติยา", "หลีกเลี่ยงการติดตามอาการ"],
    answer: 0,
  },
];

const letters = ["ก", "ข", "ค", "ง"];

export default function PreTestQuiz() {
  const [answers, setAnswers] = useState<(number | null)[]>(Array(questions.length).fill(null));
  const [showNotice, setShowNotice] = useState(false);
  const answeredCount = answers.filter((answer) => answer !== null).length;

  async function submitQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const score = answers.reduce<number>((total, answer, index) => total + (answer === questions[index].answer ? 1 : 0), 0);
    if (answeredCount !== questions.length) {
      setShowNotice(true);
      document.getElementById(`question-${answers.findIndex((answer) => answer === null) + 1}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    try {
      await recordLearningActivity("แบบทดสอบก่อนเรียน", Math.round((score / questions.length) * 100), {
        correct_answers: score,
        total_questions: questions.length,
      });
    } catch {
      // Keep the quiz result available even if activity logging is temporarily unavailable.
    }
    window.location.assign(`/post-test?score=${score}&total=${questions.length}`);
  }

  return (
    <main className="dashboard-content quiz-content">
      <div className="quiz-heading">
        <div>
          <span className="quiz-kicker">MEDCLUE · KNOWLEDGE CHECK</span>
          <h1>แบบทดสอบก่อนเรียน</h1>
          <p>ทบทวนความเข้าใจพื้นฐานเรื่องการให้ยาอย่างปลอดภัย</p>
        </div>
        <Link className="quiz-back-link" href="/lessons">← กลับไปโซนเรียนรู้</Link>
      </div>

      <div className="quiz-overview">
        <div className="quiz-overview-icon" aria-hidden="true">✦</div>
        <div className="quiz-overview-copy">
          <strong>พร้อมเริ่มทำแบบทดสอบหรือยัง?</strong>
          <span>มีทั้งหมด 10 ข้อ เลือกคำตอบที่ถูกต้องที่สุดเพียงข้อเดียว</span>
        </div>
        <div className="quiz-progress-label"><strong>{answeredCount}</strong><span> / 10 ตอบแล้ว</span></div>
      </div>

      <form className="quiz-form" onSubmit={submitQuiz}>
        {questions.map((question, questionIndex) => (
          <fieldset className="quiz-question-card" id={`question-${questionIndex + 1}`} key={question.prompt}>
            <legend className="quiz-question-title">
              <span className="quiz-question-number">{String(questionIndex + 1).padStart(2, "0")}</span>
              <span>{question.prompt}</span>
            </legend>
            <div className="quiz-options">
              {question.options.map((option, optionIndex) => (
                <label className={`quiz-option${answers[questionIndex] === optionIndex ? " selected" : ""}`} key={option}>
                  <input
                    type="radio"
                    name={`question-${questionIndex}`}
                    value={optionIndex}
                    checked={answers[questionIndex] === optionIndex}
                    onChange={() => {
                      setAnswers((previous) => previous.map((answer, index) => index === questionIndex ? optionIndex : answer));
                      setShowNotice(false);
                    }}
                  />
                  <span className="quiz-option-letter">{letters[optionIndex]}</span>
                  <span className="quiz-option-text">{option}</span>
                  <span className="quiz-option-check" aria-hidden="true">✓</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="quiz-submit-panel">
          <div><strong>ตรวจคำตอบเรียบร้อยแล้ว?</strong><span>ส่งคำตอบเพื่อดูคะแนนและสรุปผลของคุณ</span></div>
          <button className="quiz-submit-button" type="submit">ส่งคำตอบ <span aria-hidden="true">→</span></button>
        </div>
        {showNotice && <p className="quiz-validation" role="alert">กรุณาตอบให้ครบทุกข้อก่อนส่งคำตอบ ({answeredCount}/10 ข้อ)</p>}
      </form>
    </main>
  );
}
