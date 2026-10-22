import DashboardShell from "../../components/DashboardShell";
import LearningZoneContent from "./LearningZoneContent";

export default function LessonsPage() {
  return (
    <DashboardShell page="lessons">
      <LearningZoneContent />
    </DashboardShell>
  );
}
