import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";

export default function BannerDismissible() {
  return <Banner tone="warning" title="Two categories need review" onDismiss={() => {}} actions={<Button variant="subtle" size="sm">Review</Button>}>Grocery and transport are over pace.</Banner>;
}
