import {createIsomorphicFn} from '@tanstack/react-start';
import {getRequest} from '@tanstack/react-start/server';
import {brandPages, ogAssetPath} from './model';
import revision from './revision.json';
import { socialLayout } from './social-layout';
import { catalogOverview } from '../lib/catalog-overviews';
import {catalogOverviews, componentSlugFromPath, guideSlugFromPath, markdownHrefForPath} from '../lib/catalog-paths';
import {SITE_ORIGIN, siteOrigin} from '../site';

const getOrigin = createIsomorphicFn().server(() => new URL(getRequest().url).origin).client(() => window.location.origin);

export function pageMetadata(path: string, title: string, description: string) {
  // Prerender uses a temporary loopback server; published heads must use the public origin.
  const origin = import.meta.env.PROD ? SITE_ORIGIN : siteOrigin(getOrigin());
  const component = componentSlugFromPath(path);
  const guide = guideSlugFromPath(path);
  const catalog = catalogOverviews.find(page => page.path === path);
  const overview = Boolean(catalog || path === "/libraries/overview" || path === "/articles/overview");
  const article = Boolean(component || (guide && !overview));
  const assetPath = component ? `/components/${component}` : guide === "changelog" ? "/"
    : guide === "skill/ghost-ui" ? "/docs/skill/overview" : guide ? `/docs/${guide}`
    : catalog ? "/"
    : path === "/brand/overview" ? "/brand" : path;
  const { width: imageWidth, height: imageHeight } = socialLayout;
  const imageAlt = assetPath === "/"
    ? "Ghost UI, with Calendar, Chart, Chat, and Kanban examples"
    : `${title} — Ghost UI, with Gosh at ease`;
  const image = new URL(`${ogAssetPath(assetPath)}?v=${revision.revision}`,origin).href;
  const url = new URL(path,origin).href;
  const markdown = markdownHrefForPath(path);
  const absolute = (href: string) => new URL(href, origin).href;
  const website = {'@type':'WebSite','@id':`${origin}/#website`,url:`${origin}/`,name:'Ghost UI',inLanguage:'en'};
  const hub = catalogOverviews.find(page => component && path.startsWith(`/${page.section}/`))
    ?? (path.startsWith('/brand/') ? brandPages.find(page => page.path === '/brand/overview') : undefined)
    ?? (path.startsWith('/libraries/') ? {path:'/libraries/overview',label:'Libraries'} : undefined)
    ?? (path.startsWith('/articles/') ? {path:'/articles/overview',label:'Articles'} : undefined);
  const breadcrumbs = path === '/' ? [] : [
    {path:'/',label:'Ghost UI'},
    ...(hub && hub.path !== path ? [hub] : []),
    {path,label:title.split(' · Ghost UI')[0]},
  ];
  const graph = [
    website,
    {
      '@type': overview ? 'CollectionPage' : path === '/brand/overview' ? 'AboutPage' : 'WebPage',
      '@id': `${url}#page`, url, name:title, description, inLanguage:'en',
      isPartOf:{'@id':website['@id']}, primaryImageOfPage:{'@type':'ImageObject',url:image,width:imageWidth,height:imageHeight},
      ...(breadcrumbs.length ? {breadcrumb:{'@id':`${url}#breadcrumbs`}} : {}),
      ...(article ? {mainEntity:{'@id':`${url}#article`}} : {}),
      ...(catalog ? {mainEntity:{
        '@type':'ItemList',
        itemListElement:catalogOverview(catalog.section).entries.map((entry, index) => ({
          '@type':'ListItem', position:index + 1, name:entry.label, url:absolute(entry.href),
        })),
      }} : {}),
      ...(!article && markdown ? {encoding:{'@type':'MediaObject',encodingFormat:'text/markdown',contentUrl:absolute(markdown)}} : {}),
    },
    ...(article ? [{
      '@type':'TechArticle', '@id':`${url}#article`, headline:title, description, inLanguage:'en', image,
      mainEntityOfPage:{'@id':`${url}#page`},
      ...(markdown ? {encoding:{'@type':'MediaObject',encodingFormat:'text/markdown',contentUrl:absolute(markdown)}} : {}),
    }] : []),
    ...(breadcrumbs.length ? [{
      '@type':'BreadcrumbList', '@id':`${url}#breadcrumbs`,
      itemListElement:breadcrumbs.map((crumb, index) => ({
        '@type':'ListItem', position:index + 1, name:crumb.label, item:absolute(crumb.path),
      })),
    }] : []),
  ];
  return {
    meta: [
      {title}, {name:'description',content:description},
      {name:'robots',content:'index, follow, max-image-preview:large'},
      {property:'og:type',content:article ? 'article' : 'website'}, {property:'og:site_name',content:'Ghost UI'},
      {property:'og:title',content:title}, {property:'og:description',content:description},
      {property:'og:url',content:url}, {property:'og:image',content:image},
      {property:'og:image:type',content:'image/png'}, {property:'og:image:width',content:String(imageWidth)},
      {property:'og:image:height',content:String(imageHeight)}, {property:'og:image:alt',content:imageAlt},
      {name:'twitter:card',content:'summary_large_image'}, {name:'twitter:title',content:title},
      {name:'twitter:description',content:description}, {name:'twitter:image',content:image},
      {name:'twitter:image:alt',content:imageAlt},
    ],
    links:[{rel:'canonical',href:url}, ...(markdown ? [{rel:'alternate',type:'text/markdown',href:new URL(markdown,origin).href,title:'Markdown'}] : [])],
    scripts:[{type:'application/ld+json',children:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')}],
  };
}
