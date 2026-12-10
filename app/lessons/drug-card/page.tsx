import DashboardShell from "../../../components/DashboardShell";
import DrugCardExperience from "./DrugCardExperience";

export const metadata = {
  title: "Drug Card | MedClue",
  description: "ทบทวนความรู้และรายละเอียดของยา",
};

export default function DrugCardPage() {
  return (
    <DashboardShell page="drug-card">
      <DrugCardExperience />
    </DashboardShell>
  );
}
