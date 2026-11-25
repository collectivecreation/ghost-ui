// @ts-nocheck
/// <reference types="vite/client" />
import { browser } from 'fumadocs-mdx/runtime/browser';
import type * as Config from '../source.config';

const create = browser<typeof Config, import("fumadocs-mdx/runtime/types").InternalTypeConfig & {
  DocData: {
  }
}>();
const browserCollections = {
  docs: create.doc("docs", import.meta.glob(["./**/*.{mdx,md}"], {
    "base": "./../content/docs",
    "query": "?collection=docs",
    "eager": false
  })),
  components: create.doc("components", import.meta.glob(["./**/*.{mdx,md}"], {
    "base": "./../content/components",
    "query": "?collection=components",
    "eager": false
  })),
};
export default browserCollections;