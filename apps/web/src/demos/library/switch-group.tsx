import { useState } from "react";
import { Fieldset } from "@/components/ui/fieldset";
import { Switch } from "@/components/ui/switch";
import { CheckboxGroup } from "@/components/ui/checkbox-group";
import "@/components/ui/label.css";

const options = [
  { key: "email", label: "Email notifications" },
  { key: "sms", label: "SMS notifications" },
  { key: "push", label: "Push notifications" },
];

export default function Demo() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    email: true,
    sms: false,
    push: false,
  });
  return (
    <Fieldset.Root
      style={{ minWidth: 0, maxWidth: "100%" }}
    >
      <Fieldset.Legend className="ui-form-label">Notification settings</Fieldset.Legend>
      <CheckboxGroup.Rows style={{ display: "grid", gap: 4, minWidth: 0 }}>
        {options.map((option) => (
          <Switch.Row key={option.key}>
            <Switch.Root
              checked={enabled[option.key]}
              onCheckedChange={(checked) =>
                setEnabled((previous) => ({ ...previous, [option.key]: checked }))
              }
            >
              <Switch.Thumb />
            </Switch.Root>
            {option.label}
          </Switch.Row>
        ))}
      </CheckboxGroup.Rows>
    </Fieldset.Root>
  );
}
