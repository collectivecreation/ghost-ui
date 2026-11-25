import {createFileRoute} from '@tanstack/react-router';
import {BrandCharacters} from '../brand/BrandPages';
import {pageMetadata} from '../brand/seo';

export const Route = createFileRoute('/brand/characters')({
  head: () => pageMetadata('/brand/characters','Gosh and friends · Ghost UI','Meet the five Ghost UI Spirits: Gosh, Lumi, Ember, Jack, and Hex.'),
  component:BrandCharacters,
});
