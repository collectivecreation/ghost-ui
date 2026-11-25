import { RankingField } from "@/components/ui/ranking-field";

export default function SharedDragDemo() {
  return <RankingField aria-label="Rank research priorities" options={[
    { id: "usability", label: "Usability" },
    { id: "reliability", label: "Reliability" },
    { id: "performance", label: "Performance" },
  ]} />;
}
