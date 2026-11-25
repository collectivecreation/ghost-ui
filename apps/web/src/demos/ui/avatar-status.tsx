import { Avatar } from "@/components/ui/avatar";
import ImageDemo from "./avatar-image";

export default function StatusDemo() {
  return <Avatar.Wrap><ImageDemo /><Avatar.Status tone="success" label="Online" /></Avatar.Wrap>;
}
