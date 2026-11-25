import { Star } from "lucide-react";
import { Banner } from "@/components/ui/banner";

export default function BannerCustomIcon() {
  return <Banner tone="primary" icon={<Star size={16} aria-hidden="true" />}>Marked as a favorite.</Banner>;
}
