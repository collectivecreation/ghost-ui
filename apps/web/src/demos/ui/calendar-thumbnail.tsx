import { useWebsite } from "../../website/WebsiteShell";
import { CalendarThumbnailDemo } from "./calendar";

export function CalendarThumbnail() {
  const { mobile } = useWebsite();
  return <CalendarThumbnailDemo compact={mobile} />;
}
