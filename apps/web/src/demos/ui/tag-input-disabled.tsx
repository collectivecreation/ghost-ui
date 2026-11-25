import { Field } from "@/components/ui/field";
import { TagInput } from "@/components/ui/tag-input";

export default function DisabledDemo() {
  return (
    <Field.Root disabled>
      <Field.Label htmlFor="locked-tags">Tags</Field.Label>
      <TagInput id="locked-tags" defaultValue={["Archived"]} disabled />
    </Field.Root>
  );
}
