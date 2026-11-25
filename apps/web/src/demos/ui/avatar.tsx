import { Avatar } from "@/components/ui/avatar";
import type { ReactNode } from "react";
import ImageDemo from "./avatar-image";
import { AgentAvatar } from "./avatar-identity";
import "./avatar-demo.css";

function Item({ label, children }: { label: string; children: ReactNode }) {
  return <div className="ui-avatar-demo-item">{children}<span>{label}</span></div>;
}

export default function AvatarSpecimen() {
  return (
    <div className="ui-avatar-demo-row ui-avatar-demo-overview" aria-label="Avatar examples">
      <div className="ui-avatar-demo-overview-group">
        <Item label="Image"><ImageDemo /></Item>
        <Item label="Generated">
          <Avatar name="Dylan" kind="human" />
        </Item>
        <Item label="Initials"><Avatar name="Maya Chen" /></Item>
      </div>
      <div className="ui-avatar-demo-overview-group">
        <Item label="Fallback"><Avatar.Root role="img" aria-label="User"><Avatar.Fallback /></Avatar.Root></Item>
        <Item label="AI agent"><AgentAvatar /></Item>
      </div>
    </div>
  );
}
