import { Link } from "@/components/ui/link";
import { changelogFor, changelogHeading } from "./changelog-data";
import { DocHeading } from "./DocHeading";

export function Changelog({ path }: { path?: string }) {
  const groups = changelogFor(path);
  if (!groups.length) return null;
  return <section aria-label={changelogHeading.label}>
    {path && <DocHeading id={changelogHeading.id}>{changelogHeading.label}</DocHeading>}
    {groups.map(({ date, entries }) => <div key={date}>
      {path ? <h3><time dateTime={date}>{date}</time></h3> : <DocHeading id={date}><time dateTime={date}>{date}</time></DocHeading>}
      <ul>{entries.map(entry => <li key={entry.summary}>
        {entry.summary}
        {!path && entry.pages.length > 0 && <div>{entry.pages.map((page, index) => <span key={page.href}>{index > 0 && " · "}<Link href={`${page.href}#changelog`}>{page.label}</Link></span>)}</div>}
      </li>)}</ul>
    </div>)}
  </section>;
}

Changelog.displayName = "Changelog";
