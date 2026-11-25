import { Button } from "@/components/ui/button";

export default function ButtonLoading() {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <Button variant="subtle" loading>Saving changes</Button>
      <Button variant="subtle" disabled>Save changes</Button>
    </div>
  );
}
