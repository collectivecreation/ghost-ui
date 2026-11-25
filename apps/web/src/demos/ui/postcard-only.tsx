import { useState } from "react";
import { Postcard, type CardFace } from "@/components/ui/postcard";
import { stevePostcardFront, stevePostcardBack } from "./postcard-sample";

export default function PostcardOnlyDemo() {
  return <Postcard.Root defaultFace="back">
    <Postcard.Front front={stevePostcardFront} />
    <Postcard.Back back={stevePostcardBack} />
    <Postcard.Switcher mode="button" />
  </Postcard.Root>;
}

export function ControlledPostcardDemo() {
  const [face, setFace] = useState<CardFace>("front");
  return <Postcard.Root activeFace={face} onFaceChange={setFace}>
    <Postcard.Front front={stevePostcardFront} />
    <Postcard.Back back={stevePostcardBack} />
    <Postcard.Switcher />
  </Postcard.Root>;
}
