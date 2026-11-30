# Ghost UI

Ghost UI is a React component library for product interfaces and AI workflows. Add a control, compose a data view, or build a chat interface around your existing runtime. Components use Base UI where applicable and share theme tokens you can change.

[Components](https://ghost-ui.com/components/overview) · [AI interfaces](https://ghost-ui.com/libraries/ai) · [Installation guide](https://ghost-ui.com/docs/installation)

<a href="https://ghost-ui.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/brand/og/home-dark.png" />
    <img src="apps/web/public/brand/og/home-light.png" alt="Ghost UI and its ghost mascot" />
  </picture>
</a>

## Install with shadcn

In a React 19 and TypeScript project with shadcn configured, add Button.

```sh
npx shadcn@latest add https://ghost-ui.com/r/button.json
```

```tsx
import { Button } from "@/components/ui/button";

export function SaveButton() {
  return <Button>Save note</Button>;
}
```

The registry adds the source, styles, and dependencies to your project. Adjust the import to match your shadcn alias. Change the local source to fit your product, or use [theme tokens](https://ghost-ui.com/docs/styling) to share style changes across components.

## Use the import package

`@ghost-ui/core` provides imports from the same component source. The first npm release is pending. To try the local package, follow the [build and pack guide](packages/ghost-ui/README.md).

## Develop locally

Use Node.js 26 or later with npm.

```sh
./setup.sh
npm run dev
```

Open [localhost:3110](http://localhost:3110). Run `npm run verify` to check the docs, build the website and distribution files, and run the tests.

## Contribute

Component source lives in [`src/components/ui/`](src/components/ui/). The docs site and live examples live in [`apps/web/`](apps/web/). See the [contribution guide](CONTRIBUTING.md) for how to submit a fix or improve a component.

[Architecture](CODE_DOCUMENTATION.md) · [Design principles](DESIGN_PHILOSOPHY.md) · [Report a vulnerability](SECURITY.md)

## License

Ghost UI uses the [MIT license](LICENSE). See the [third-party notices](THIRD_PARTY_NOTICES.md) for asset credits and terms.
