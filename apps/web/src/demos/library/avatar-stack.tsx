import { Avatar, type AvatarProps } from "@/components/ui/avatar";
import "./avatar-stack.css";

type Member = Omit<AvatarProps, "className">;

export function normalizeAvatarStackMax(max: number | undefined) {
  return Number.isFinite(max) ? Math.max(0, Math.floor(max as number)) : 4;
}

export function avatarStackOverflowLabel(count: number) {
  return `${count} more members`;
}

export function AvatarStackExample({ members, max = 4, label = "Members" }: { members: Member[]; max?: number; label?: string }) {
  const visible = members.slice(0, normalizeAvatarStackMax(max));
  const remaining = members.length - visible.length;
  if (members.length === 0) return null;

  return (
    <div className="demo-avatar-stack" role="group" aria-label={label}>
      {visible.map((member, index) => <Avatar key={`${member.name}-${index}`} {...member} />)}
      {remaining > 0 && (
        <span className="demo-avatar-stack__more" role="img" aria-label={avatarStackOverflowLabel(remaining)}>
          {remaining > 99 ? "99+" : `+${remaining}`}
        </span>
      )}
    </div>
  );
}

const members: Member[] = [
  { name: "Maya Chen", kind: "human" },
  { name: "Sam Lee", kind: "human" },
  { name: "Rin Patel", kind: "human" },
  { name: "Alex Kim", kind: "human" },
  { name: "Jo Park", kind: "human" },
];

export default function AvatarStackDemo() {
  return <AvatarStackExample members={members} max={3} label="Project members" />;
}
