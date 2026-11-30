import { COMPONENT_BY_SLUG, DOCS } from '../inventory.ts';
import { brandPages } from '../brand/model.ts';
import { catalogOverviews, componentPath, guidePath, markdownHrefForPath } from './catalog-paths.ts';

export const publicPages = [
  {path:'/',label:'Ghost UI React component gallery'},
  ...brandPages,
  ...catalogOverviews,
  ...DOCS.map(page => ({path:guidePath(page.slug),label:page.label})),
  ...Object.values(COMPONENT_BY_SLUG).map(page => ({path:componentPath(page.slug),label:page.label})),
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
    '## Start here',
    '',
    `- [Installation](${link('/docs/installation')}): Add Ghost UI to a React project.`,
    `- [Choose a component](${link(guidePath('guides'))}): Find the right component for your task.`,
    `- [AI coding workflow](${link(guidePath('ai-assisted-development'))}): Give a coding agent the source and context it needs.`,
    `- [Registry](${link('/docs/registry')}): Install components and inspect their dependencies.`,
  ];
  const groups = [
    {title:'Guides, libraries, and articles', match:/^\/(docs|libraries|articles)\//},
    {title:'UI components', match:/^\/components\//},
    {title:'AI elements', match:/^\/ai-elements\//},
    {title:'Optional', match:/^\/(brand\/|$)/},
  ];
  for (const {title, match} of groups) {
    lines.push('', `## ${title}`, '');
    for (const page of publicPages.filter(page => match.test(page.path))) {
      const href = markdownHrefForPath(page.path);
      const markdown = href ? `: [Markdown](${link(href)})` : '';
      lines.push(`- [${page.label}](${link(page.path)})${markdown}`);
    }
  }
  return `${lines.join('\n')}\n`;
}
