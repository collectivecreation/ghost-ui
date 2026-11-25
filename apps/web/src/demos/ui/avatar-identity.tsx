import { Avatar } from "@/components/ui/avatar";
import ImageDemo from "./avatar-image";
import "./avatar-demo.css";

export function AgentAvatar() {
  return <Avatar name="Research assistant" kind="agent" seed="research" />;
}

export default function IdentityDemo() {
  return (
    <div className="ui-avatar-demo-row" aria-label="Human, AI, and unknown identities">
      <div className="ui-avatar-demo-item"><ImageDemo /><span>Human</span></div>
      <div className="ui-avatar-demo-item"><AgentAvatar /><span>AI agent</span></div>
      <div className="ui-avatar-demo-item"><Avatar name="Unknown sender" kind="unknown" /><span>Unknown</span></div>
    </div>
  );
}
