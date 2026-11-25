import {createContext, useContext, useEffect, useRef, useState, type ComponentProps, type HTMLAttributes} from "react";
import {Check, Hash} from "lucide-react";
import {IconButton} from "@/components/ui/button";
import {Link} from "@/components/ui/link";
import {copySnippetValue} from "@/components/ui/snippet-copy";
import {Tooltip, TooltipContent} from "@/components/ui/tooltip";
import {decodeFragment, headingFragment} from "./doc-navigation";
import "./heading.css";

export const DocNavigation = createContext<((id: string) => void) | null>(null);

function HeadingCopy({id}: {id: string}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [open, setOpen] = useState(false);
  const attempt = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => { attempt.current += 1; window.clearTimeout(timer.current); }, []);

  const copy = async () => {
    const request = ++attempt.current;
    window.clearTimeout(timer.current);
    setStatus("idle");
    let next: "copied" | "failed";
    try {
      await copySnippetValue(new URL(`#${encodeURIComponent(id)}`, window.location.href).href);
      next = "copied";
    } catch { next = "failed"; }
    if (request !== attempt.current) return;
    setStatus(next);
    setOpen(true);
    timer.current = window.setTimeout(() => { setStatus("idle"); setOpen(false); }, 2000);
  };
  const feedback = status === "copied" ? "Link copied" : status === "failed" ? "Copy failed. Try again." : "Copy link to section";
  return <>
    <Tooltip.Root open={open} onOpenChange={setOpen}>
      <Tooltip.Trigger render={<IconButton type="button" size="icon-xs" variant="ghost" className="doc-heading-copy" data-status={status} aria-label="Copy link to this section" onClick={() => void copy()}
        icon={status === "copied" ? <Check size={12} strokeWidth={1.5} aria-hidden="true"/> : <Hash className="doc-heading-hash" size={12} strokeWidth={1.5} aria-hidden="true"/>}
      />}/>
      <TooltipContent>{feedback}</TooltipContent>
    </Tooltip.Root>
    <span className="doc-heading-status" role="status" aria-live="polite">{status === "idle" ? "" : feedback}</span>
  </>;
}

export function DocAnchor({href, onClick, ...props}: ComponentProps<typeof Link>) {
  const navigate = useContext(DocNavigation);
  if (href?.startsWith("#")) href = `#${encodeURIComponent(headingFragment(decodeFragment(href)))}`;
  return <Link {...props} href={href} onClick={event => {
    onClick?.(event);
    if (!navigate || !href?.startsWith("#") || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || props.target && props.target !== "_self" || props.download !== undefined) return;
    event.preventDefault();
    navigate(decodeFragment(href));
  }}/>;
}

export function DocHeading({as: Heading = "h2", id, anchorId = id, children, className, ...props}: HTMLAttributes<HTMLHeadingElement> & {as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; anchorId?: string}) {
  const canonicalId = id && headingFragment(id);
  return <Heading {...props} id={canonicalId} className={["doc-heading", className].filter(Boolean).join(" ")}>
    {id && id !== canonicalId && <span id={id} className="doc-heading-alias" aria-hidden="true"/>}
    {anchorId ? <><DocAnchor href={`#${encodeURIComponent(anchorId)}`} variant="plain" className="doc-heading-link">{children}</DocAnchor><HeadingCopy key={anchorId} id={headingFragment(anchorId)}/></> : children}
  </Heading>;
}
