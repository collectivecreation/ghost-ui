import { COMPONENT_BY_SLUG, DOCS } from '../inventory';
import { brandPages } from '../brand/model';

export const publicPages = [
  {path:'/',label:'Ghost UI React component gallery'},
  ...brandPages,
  ...DOCS.map(page => ({path:`/docs/${page.slug}`,label:page.label})),
  ...Object.values(COMPONENT_BY_SLUG).map(page => ({path:`/components/${page.slug}`,label:page.label})),
];

/** A navigation aid for coding tools; page Markdown remains the source of detail. */
export function discoveryText(origin: string) {
  const link = (path: string) => new URL(path,origin).href;
  const lines = [
    '# Ghost UI',
    '',
    '> A React component library with editable source, shared styling, and explicit application state.',
    '',
    'Start with installation and the guide for your task. Component pages document the real parts, examples and API. The application owns transport, persistence, authorization and tool execution. AI SDK integrations are optional.',
    '',
    `Installation: ${link('/docs/installation')}`,
    `Choose a component: ${link('/docs/guides')}`,
    `AI coding workflow: ${link('/docs/ai-assisted-development')}`,
    `Registry: ${link('/docs/registry')}`,
    `Foundations and inspirations: ${link('/docs/acknowledgements')}`,
    '',
    '## Documentation',
    '',
  ];
  for (const page of publicPages) {
    const match = page.path.match(/^\/(docs|components)\/([a-z0-9/-]+)$/);
    const markdown = match ? ` — [Markdown](${link(`/api/markdown?kind=${match[1]}&slug=${encodeURIComponent(match[2])}`)})` : '';
    lines.push(`- [${page.label}](${link(page.path)})${markdown}`);
  }
  return `${lines.join('\n')}\n`;
}
