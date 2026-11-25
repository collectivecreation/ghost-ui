/*! @license
Steve Jobs, January 1984 — Bernard Gotfryd, Library of Congress.
Source: https://commons.wikimedia.org/wiki/File:Steve_Jobs_and_Macintosh_computer,_January_1984,_by_Bernard_Gotfryd_-_edited.jpg
Public domain / no known copyright restrictions.
Adaptation: image_gen square face crop and monochrome conversion; resized to 256px WebP.
*/
import { Avatar } from "@/components/ui/avatar";

export default function ImageDemo() {
  return (
    <Avatar.Root role="img" aria-label="Steve Jobs">
      <Avatar.Image src="/avatars/steve-jobs.webp" alt="" />
      <Avatar.Fallback />
    </Avatar.Root>
  );
}
