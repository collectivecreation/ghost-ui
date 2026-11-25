import { Postcard } from "@/components/ui/postcard";
import { stevePostcardFront, stevePostcardBack } from "./postcard-sample";

export default function ProgressPostcardDemo() {
  return <Postcard.Root autoplay autoplayInterval={8000} progress="background" defaultFace="back">
    <Postcard.Front front={stevePostcardFront} />
    <Postcard.Back back={stevePostcardBack} />
    <Postcard.Switcher />
  </Postcard.Root>;
}
