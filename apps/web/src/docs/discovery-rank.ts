/** Prefer a component name over guide prose; preserve order within each tier. */
export function discoveryRank(item: { label: string; url: string; aliases?: readonly string[] }, query: string) {
  const normalize = (value: string) => value.toLowerCase().replace(/[\s-]+/g, "");
  const text = normalize(query);
  const component = /^\/(?:components|ai-elements)\/(?!overview(?:[?#]|$))/.test(item.url);
  const exactName = normalize(item.label) === text;
  const exactAlias = (item.aliases ?? []).some(name => normalize(name) === text);
  return component ? (exactName ? 0 : exactAlias ? 1 : 2) : (exactName || exactAlias ? 3 : 4);
}
