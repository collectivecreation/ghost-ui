import { Field } from "@/components/ui/field";
import { Rating } from "@/components/ui/rating";
import { Slider } from "@/components/ui/slider";

export function RatingStates() {
  return <div style={{ display: "grid", gap: 16 }}>
    <Field.Root><Field.Label>Not answered</Field.Label><Rating.Root aria-label="Unanswered rating" /></Field.Root>
    <Field.Root><Field.Label>Saved answer</Field.Label><Rating.Root aria-label="Saved rating" value={4} readOnly /></Field.Root>
    <Field.Root disabled><Field.Label>Unavailable</Field.Label><Rating.Root aria-label="Unavailable rating" value={3} disabled /></Field.Root>
  </div>;
}

export function SteppedSliderDemo({ thumbVariant }: { thumbVariant?: "fill" | "fixed" }) {
  return <div style={{ display: "grid", gap: 24, width: 280, maxWidth: "100%" }}>
    {[false, true].map(disabled => <Slider.Root key={String(disabled)} thumbVariant={thumbVariant} min={1} max={5} step={1} defaultValue={3} disabled={disabled}>
      <Slider.Label>{disabled ? "Unavailable" : "Detail level"}</Slider.Label><Slider.Value />
      <Slider.Control><Slider.Track><Slider.Indicator /><Slider.Thumb index={0} /></Slider.Track></Slider.Control>
    </Slider.Root>)}
  </div>;
}
