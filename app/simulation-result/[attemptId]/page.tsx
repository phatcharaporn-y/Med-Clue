import RoutePlaceholder from "../../../components/RoutePlaceholder";

export default async function SimulationResultPage({
  params,
}: PageProps<"/simulation-result/[attemptId]">) {
  const { attemptId } = await params;
  return <RoutePlaceholder title={`Simulation Result · ${attemptId}`} />;
}
