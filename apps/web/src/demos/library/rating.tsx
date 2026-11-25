import type { ReactNode } from "react";
import { Heart } from "lucide-react";
import { Rating } from "@/components/ui/rating";
import { Field } from "@/components/ui/field";

function RatingExample({ label, children }: { label: string; children: ReactNode }) {
  return <Field.Root style={{ width: "fit-content", maxWidth: "100%", marginInline: "auto", alignItems: "flex-start", textAlign: "start" }}><Field.Label>{label}</Field.Label>{children}</Field.Root>;
}

export function BasicStarDemo() { return <RatingExample label="How useful was this answer?"><Rating.Root aria-label="How useful was this answer?" defaultValue={3} /></RatingExample>; }
export function NumberDemo() { return <RatingExample label="Rate the answer from one to five"><Rating.Root aria-label="Rate the answer from one to five" variant="number" defaultValue={4} /></RatingExample>; }
export function CustomIconDemo() { return <RatingExample label="How much did you like this idea?"><Rating.Root aria-label="How much did you like this idea?" variant="custom" icon={<Heart />} getDescription={option => ["Not useful", "Needs work", "Useful", "Great idea", "Save this idea"][option.value - 1] ?? option.label} defaultValue={3} /></RatingExample>; }
export function EmojiDemo() { return <RatingExample label="How did this session feel?"><Rating.Root aria-label="How did this session feel?" variant="emoji" defaultValue={4} /></RatingExample>; }
export function OutlineNumberDemo() { return <RatingExample label="Rate the research quality"><Rating.Root aria-label="Rate the research quality" variant="number" appearance="outline" defaultValue={4} /></RatingExample>; }
export function OutlineEmojiDemo() { return <RatingExample label="How did this session feel?"><Rating.Root aria-label="Session sentiment with outlined choices" variant="emoji" appearance="outline" defaultValue={4} /></RatingExample>; }
export function HalfStarDemo() { return <RatingExample label="Rate the answer quality"><Rating.Root aria-label="Rate the answer quality" name="answer-quality" precision={0.5} defaultValue={3.5} /></RatingExample>; }
export function HalfHeartDemo() { return <RatingExample label="How much did you like this idea?"><Rating.Root aria-label="Idea rating in half points" variant="custom" icon={<Heart />} precision={0.5} defaultValue={1.5} /></RatingExample>; }
export function InlineDescriptionDemo() { return <RatingExample label="How useful was this answer?"><Rating.Root aria-label="Answer rating with visible feedback" defaultValue={3} showDescription /></RatingExample>; }
export function NpsDemo() { return <div data-preview-wide><RatingExample label="How likely are you to recommend this assistant?"><Rating.Root aria-label="How likely are you to recommend this assistant?" variant="nps" defaultValue={8} appearance="outline" /></RatingExample></div>; }
export function LinearScaleDemo() { return <RatingExample label="How confident are you about this release?"><Rating.Root aria-label="How confident are you about this release?" variant="linear" defaultValue={5} appearance="outline" /></RatingExample>; }
export function OpinionScaleDemo() { return <RatingExample label="I can find the information I need."><Rating.Root aria-label="I can find the information I need." variant="opinion" defaultValue={4} appearance="outline" /></RatingExample>; }
export function CsatDemo() { return <RatingExample label="How satisfied are you with the answer?"><Rating.Root aria-label="How satisfied are you with the answer?" variant="csat" defaultValue={4} /></RatingExample>; }
export default function Demo() { return <BasicStarDemo />; }

export function Thumbnail() { return <BasicStarDemo />; }
