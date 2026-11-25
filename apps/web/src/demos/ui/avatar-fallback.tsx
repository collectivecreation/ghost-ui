import { Avatar } from "@/components/ui/avatar";

export default function FallbackDemo() {
  return (
    <Avatar.Root role="img" aria-label="Maya Chen">
      <Avatar.Image src="/avatar-image-that-does-not-exist.svg" alt="" />
      <Avatar.Fallback />
    </Avatar.Root>
  );
}
