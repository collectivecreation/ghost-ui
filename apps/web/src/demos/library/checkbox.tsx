import { Checkbox } from "@/components/ui/checkbox";

export default function Demo({ variant = "default" }: { variant?: "default" | "interactive" }) {
  return (
    <div style={{ minWidth: 0, maxWidth: "100%" }}>
      <Checkbox.Row variant={variant}>
        <Checkbox.Root defaultChecked>
          <Checkbox.Indicator />
        </Checkbox.Root>
        Enable notifications
      </Checkbox.Row>
    </div>
  );
}

export function InteractiveDemo() {
  return <Demo variant="interactive" />;
}
