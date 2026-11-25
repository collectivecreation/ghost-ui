import { createFileRoute } from '@tanstack/react-router';
import { discoveryText } from '../lib/public-pages';
import { siteOrigin } from '../site';

export const Route = createFileRoute('/llms.txt')({
  server:{handlers:{GET:({request}:{request:Request}) => new Response(discoveryText(siteOrigin(new URL(request.url).origin)), {
    headers:{'Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=300','X-Robots-Tag':'noindex, follow'},
  })}},
});
