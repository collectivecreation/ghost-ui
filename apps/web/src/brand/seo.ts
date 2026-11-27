import {createIsomorphicFn} from '@tanstack/react-start';
import {getRequest} from '@tanstack/react-start/server';
import {ogAssetPath} from './model';
import revision from './revision.json';
import {catalogOverviews, componentSlugFromPath, guideSlugFromPath, markdownHrefForPath} from '../lib/catalog-paths';
import {SITE_ORIGIN, siteOrigin} from '../site';

const getOrigin = createIsomorphicFn().server(() => new URL(getRequest().url).origin).client(() => window.location.origin);

export function pageMetadata(path: string, title: string, description: string) {
  // Prerender uses a temporary loopback server; published heads must use the public origin.
  const origin = import.meta.env.PROD ? SITE_ORIGIN : siteOrigin(getOrigin());
  const component = componentSlugFromPath(path);
  const guide = guideSlugFromPath(path);
  const assetPath = component ? `/components/${component}` : guide ? `/docs/${guide}`
    : catalogOverviews.some(page => page.path === path) ? "/"
    : path === "/brand/overview" ? "/brand" : path;
  const image = new URL(`${ogAssetPath(assetPath)}?v=${revision.revision}`,origin).href;
  const url = new URL(path,origin).href;
  const markdown = markdownHrefForPath(path);
  const website = {'@type':'WebSite','@id':`${origin}/#website`,url:`${origin}/`,name:'Ghost UI',inLanguage:'en'};
  const graph = path === '/' ? [website] : [website, {
    '@type':(component || guide) ? 'TechArticle' : 'WebPage', '@id':`${url}#page`, url,
    name:title, headline:title, description, inLanguage:'en',
    isPartOf:{'@id':website['@id']}, mainEntityOfPage:url,
    ...(markdown ? {encoding:{'@type':'MediaObject',encodingFormat:'text/markdown',contentUrl:new URL(markdown,origin).href}} : {}),
  }];
  return {
    meta: [
      {title}, {name:'description',content:description},
      {name:'robots',content:'index, follow, max-image-preview:large'},
      {property:'og:type',content:'website'}, {property:'og:site_name',content:'Ghost UI'},
      {property:'og:title',content:title}, {property:'og:description',content:description},
      {property:'og:url',content:url}, {property:'og:image',content:image},
      {property:'og:image:type',content:'image/png'}, {property:'og:image:width',content:'1200'},
      {property:'og:image:height',content:'630'}, {property:'og:image:alt',content:`${title} — Ghost UI, with Gosh at ease`},
      {name:'twitter:card',content:'summary_large_image'}, {name:'twitter:title',content:title},
      {name:'twitter:description',content:description}, {name:'twitter:image',content:image},
      {name:'twitter:image:alt',content:`${title} — Ghost UI, with Gosh at ease`},
    ],
    links:[{rel:'canonical',href:url}, ...(markdown ? [{rel:'alternate',type:'text/markdown',href:new URL(markdown,origin).href,title:'Markdown'}] : [])],
    scripts:[{type:'application/ld+json',children:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')}],
  };
}
