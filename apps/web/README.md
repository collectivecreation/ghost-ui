# Analytics and search discovery

`ghost-ui.com` is canonical. The Worker redirects the other configured hosts. The public inventory feeds the sitemap, `llms.txt`, and prerendering. Docs, component pages, and the two component overviews serve authored Markdown on their canonical URLs when requested with `Accept: text/markdown`.

## Google Tag Manager and GA4

The site loads container `GTM-NX7L5527` on public production pages with consent denied by default. In the container, configure your consent banner and require `analytics_storage` for GA4 tags. Connect the GA4 web stream and disable both the Google tag's automatic `page_view` and GA4's history-based page views.

- Trigger a GA4 `page_view` on `ghost_page_view`. Map `page_location`, `page_title`, and `page_referrer` from Data Layer Variables.
- Forward `view_component`, `view_example`, `view_install`, `view_code`, `copy_install_command`, and `copy_code` as GA4 events. Map `page_location` on these tags as well. Register `component_slug` and `example_id` as event-scoped custom dimensions and map them from the data layer. `view_example` counts each visible example once per component visit.
- Mark `copy_install_command` and `copy_code` as key events. These measure successful clipboard writes. Check DebugView after granting consent, then check that declining consent suppresses GA4 tags in Tag Assistant.

[GA4 events in Tag Manager](https://support.google.com/tagmanager/answer/13034206) · [Consent setup](https://developers.google.com/tag-platform/security/guides/consent) · [SPA page views](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications)

## Production activation

Submit `https://ghost-ui.com/sitemap.xml` in Search Console. In Cloudflare, open the `ghost-ui.com` zone and enable **Overview → Quick Actions → Search for Agents**. Review the plan limits and restrict indexing to public pages. Cloudflare publishes the search metadata when the zone feature is enabled.

After indexing, run `curl -fsSG https://ghost-ui.com/.well-known/search --data-urlencode 'q=How do I install Button?'` and check the response for canonical Ghost UI sources. Verify authored Markdown separately with `curl -fsS -H 'Accept: text/markdown' https://ghost-ui.com/components/button`.

[Cloudflare Search for Agents](https://developers.cloudflare.com/ai-search/how-to/search-for-agents/) · [Google sitemap submission](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Release to production

In Cloudflare, open **Workers & Pages → ghost-ui-web → Settings → Builds**. Connect `collectivecreation/ghost-ui` and set the production branch to `main`. Run commands from the repository root. Leave the production build command empty and set the production deploy command to `npm run deploy`. Keep preview builds on the preview command.

The production command stages and checks the registry, builds the site, and deploys the Worker tagged with the Git commit. It checks that the tagged version serves all production traffic and that the live home, Introduction, and Button pages serve the new JavaScript and CSS. A successful preview cannot pass these checks.

[Cloudflare build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
