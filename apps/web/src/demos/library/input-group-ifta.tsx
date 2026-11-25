import { Mail } from "lucide-react";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";
import { DateInput } from "@/components/ui/date-input";

export function InputGroupIftaLeadingDemo() {
  return <Field.Root placement="ifta"><Field.Label>Work email</Field.Label><InputGroup.Root><InputGroup.Addon><Mail aria-hidden="true" /></InputGroup.Addon><InputGroup.Control defaultValue="alex@example.com" type="email" /></InputGroup.Root></Field.Root>;
}

export function InputGroupIftaTrailingDemo() {
  return <DateInput label="Review date" fieldPlacement="ifta" defaultValue="2026-10-21" />;
}
