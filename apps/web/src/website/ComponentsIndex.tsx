import { catalogOverview, type CatalogSection } from "../lib/catalog-overviews";
import { adjacentPages } from "../docs/navigation";
import { pageMetadata } from "../brand/seo";
import { GuidePage } from "./GuidePage";
import { SiteLink } from "./SiteLink";

export function catalogOverviewHead(section: CatalogSection) {
  const { path, label, description } = catalogOverview(section);
  return pageMetadata(path, `${label} · Ghost UI`, description);
}

export function ComponentsIndex({section}: {section: CatalogSection}) {
  const { label, description, path, entries } = catalogOverview(section);
  return <GuidePage slug="overview" title={label} description={description} toc={[]} actions={{
    markdown: "",
    pageUrl: path,
    markdownUrl: `/api/markdown?kind=catalog&slug=${section}`,
    title: label,
    ...adjacentPages("", section),
  }}>
    <table className="website-catalog-table" aria-label={label}>
      <thead><tr><th scope="col">Name</th><th scope="col">Description</th></tr></thead>
      <tbody>{entries.map(entry => <tr key={entry.slug}>
        <th scope="row"><SiteLink to={entry.href}>{entry.label}</SiteLink></th>
        <td>{entry.description}</td>
      </tr>)}</tbody>
    </table>
  </GuidePage>;
}
