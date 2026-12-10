import DashboardShell from "../../components/DashboardShell";
import TenRightsExperience from "./TenRightsExperience";

export default function TenRightsPage() {
  return (
    <DashboardShell page="lessons" title="โซนเรียนรู้">
      <TenRightsExperience />
    </DashboardShell>
  );
}
