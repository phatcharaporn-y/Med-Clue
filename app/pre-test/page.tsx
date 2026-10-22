import DashboardShell from "../../components/DashboardShell";
import PreTestQuiz from "./PreTestQuiz";

export default function PreTestPage() {
  return (
    <DashboardShell page="other" title="แบบทดสอบก่อนเรียน">
      <PreTestQuiz />
    </DashboardShell>
  );
}
