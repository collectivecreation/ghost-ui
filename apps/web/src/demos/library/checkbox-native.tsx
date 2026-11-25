import { Checkbox } from "@/components/ui/checkbox";

export default function CheckboxNative() {
  return (
    <Checkbox.Row>
      <Checkbox.Root
        id="native-notifications"
        nativeButton
        render={<button type="button" />}
      >
        <Checkbox.Indicator />
      </Checkbox.Root>
      Enable notifications
    </Checkbox.Row>
  );
}
