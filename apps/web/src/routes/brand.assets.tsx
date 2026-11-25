import {createFileRoute} from '@tanstack/react-router';
import {BrandAssets} from '../brand/BrandPages';
import {pageMetadata} from '../brand/seo';

export const Route = createFileRoute('/brand/assets')({
  head: () => pageMetadata('/brand/assets','Brand assets · Ghost UI','Download Ghost UI logos, icons, static and animated Spirits, and social artwork.'),
  component:BrandAssets,
});
