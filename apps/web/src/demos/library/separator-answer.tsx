import { Message, MessageBody } from "@/components/ui/message";
import { Separator } from "@/components/ui/separator";

export default function Demo() {
  return <Message actor="assistant" style={{ width: "min(100%, 400px)" }}>
    <MessageBody style={{ display: "grid", gap: "var(--space-3)" }}>
      <p><span>Recommendation.</span> Start with a small pilot. Test the new onboarding flow with five users.</p>
      <Separator />
      <p><span>Next steps.</span> Fix the largest issue, then test again before release.</p>
    </MessageBody>
  </Message>;
}
