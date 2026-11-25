import { Input, type InputControlSize } from "@/components/ui/input";

export default function InputSizes({ controlSize = "base" }: { controlSize?: InputControlSize }) {
  return <Input controlSize={controlSize} aria-label="Workspace email" type="email" autoComplete="email" placeholder="name@example.com" />;
}
