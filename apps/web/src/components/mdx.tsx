import { Children, isValidElement, type ComponentPropsWithRef, type ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import { SiteLink as Link } from "../website/SiteLink";
import { Link as GhostLink, type LinkProps } from "../../../../src/components/ui/link";
import { COMPONENT_BY_SLUG } from "../inventory";
import { componentPageLabel, componentThumbnail, DocumentationPreview } from "../docs/DocumentationPreview";
import { PageActionIcon, pageActionCategory } from "../docs/page-action-icons";
import { CodeBlock } from "../docs/CodeBlock";
import { Preview } from "../docs/Preview";
import { Snippet } from "../docs/Snippet";
import { Structure } from "../docs/Structure";
import { ApiTable } from "../docs/ApiTable";
import { Table } from "../../../../src/components/ui/table";
import {DocAnchor, DocHeading} from "../docs/DocHeading";
import "../docs/prose-table.css";
import { CharacterLegend } from "../brand/Mascot";

// F1.1 foundation: MDX component map binding Fumadocs bodies to existing
// Ghost masters. Typeset owns document rhythm; interactive masters opt out.
export function MdxLink({
  href,
  children,
  className,
  ...linkProps
}: {
  href?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithRef<"a">, "href"> & Pick<LinkProps, "variant" | "icon">) {
  const props = {...linkProps, className: ["doc-link", className].filter(Boolean).join(" ")};
  const category = typeof href === "string" ? pageActionCategory(href) : undefined;
  const componentSlug = category === "component" ? href?.match(/^\/components\/([^/?#]+)/)?.[1] : undefined;
  const component = componentSlug && COMPONENT_BY_SLUG[componentSlug] ? componentSlug : undefined;
  const library = category === "library";
  const reference = category && typeof href === "string"
    ? <span className="docs-reference"><PageActionIcon href={href} size={14}/><span>{children}</span></span>
    : children;
  const preview = component && !props.download ? componentThumbnail(component) : null;
  if (component && preview && typeof href === "string" && !href.startsWith("//")) {
    return <DocumentationPreview label={componentPageLabel(component)} preview={preview}>
      <Link to={href} variant="default" icon={false} {...props}>{reference}</Link>
    </DocumentationPreview>;
  }
  if (typeof href === "string" && href.startsWith("/") && !href.startsWith("//")) {
    if (props.download !== undefined) {
      return <GhostLink href={href} {...props}>{children}</GhostLink>;
    }
    return <Link to={href} variant="default" {...(component || library ? {icon:false} : {})} {...props}>{reference}</Link>;
  }
  return (
    <DocAnchor href={href} {...props}>
      {children}
    </DocAnchor>
  );
}

export function codeText(children: ReactNode): string {
  return Children.toArray(children).map(child => typeof child === "string" || typeof child === "number" ? String(child) : isValidElement<{ children?: ReactNode }>(child) ? codeText(child.props.children) : "").join("");
}

function MdxPre({ children, ...props }: { children?: ReactNode; "data-language"?: string }) {
  return <CodeBlock code={codeText(children)} language={props["data-language"] ?? "text"} />;
}

export const mdxComponents: MDXComponents = {
  CharacterLegend,
  Preview,
  CodeBlock,
  Snippet,
  Structure,
  ApiTable,
  Table,
  pre: MdxPre,
  a: MdxLink,
  h1: props => <DocHeading as="h1" {...props}/>,
  h2: props => <DocHeading as="h2" {...props}/>,
  h3: props => <DocHeading as="h3" {...props}/>,
  h4: props => <DocHeading as="h4" {...props}/>,
  h5: props => <DocHeading as="h5" {...props}/>,
  h6: props => <DocHeading as="h6" {...props}/>,
  // Bind every table region to the same owner. Native cells would miss its
  // readable first-column sizing and wrapping contract.
  thead: Table.Header,
  tbody: Table.Body,
  tfoot: Table.Footer,
  tr: Table.Row,
  th: (props) => <Table.Head {...props} widthMode="fill" />,
  td: Table.Cell,
  caption: Table.Caption,
  table: ({ children }) => (
    <Table className="web-prose-table" variant="ghost" layout="wrap">{children}</Table>
  ),
};
