import { Field } from "@/components/ui/field";
import { TagInput } from "@/components/ui/tag-input";

export default function LimitDemo() {
  return (
    <Field.Root>
      <Field.Label htmlFor="release-tags">Release tags</Field.Label>
      <TagInput id="release-tags" defaultValue={["Ready", "Reviewed"]} maxValues={3} placeholder="Add a tag" />
      <Field.Description>Up to three tags.</Field.Description>
    </Field.Root>
  );
}
