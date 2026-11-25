import { createFileRoute } from "@tanstack/react-router";
import { componentSource, source } from "../../lib/source";
import { createMarkdownResponse } from "../../docs/markdown-response";

export const markdownResponse = createMarkdownResponse({ componentSource, source });
export const Route = createFileRoute("/api/markdown")({ server: { handlers: { GET: ({ request }: { request: Request }) => markdownResponse(request) } } });
