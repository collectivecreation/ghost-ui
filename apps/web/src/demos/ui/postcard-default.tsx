import { Postcard } from "@/components/ui/postcard";
import { stevePostcardFront, stevePostcardBack } from "./postcard-sample";

export default function DefaultPostcardDemo() {
  return <Postcard.Root variant="subtle" defaultFace="back">
    <Postcard.Front front={stevePostcardFront} />
    <Postcard.Back back={stevePostcardBack} />
    <Postcard.Switcher />
  </Postcard.Root>;
}

export function GhostPostcardDemo() {
  return <Postcard.Root variant="ghost" defaultFace="back">
    <Postcard.Front front={stevePostcardFront} />
    <Postcard.Back back={stevePostcardBack} />
    <Postcard.Switcher />
  </Postcard.Root>;
}
