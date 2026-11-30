# Ghost UI

[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Editable React components for product interfaces, built on Base UI. Use individual controls, compose data-rich views, or build AI interfaces around your existing runtime. [Browse the documentation and gallery](https://ghost-ui.com).

## Install with shadcn

In a React project with shadcn configured, run this command to add Message.

```sh
npx shadcn@latest add https://ghost-ui.com/r/message.json
```

```tsx
import { Message, MessageBody } from "@/components/ui/message";

<Message actor="assistant"><MessageBody>Your draft is ready.</MessageBody></Message>
```

The registry copies editable source and styles into your project. Import the installed token sheet once before component CSS. See the [installation guide](https://ghost-ui.com/docs/installation) for setup and styling.

## Use the import package

`@ghost-ui/core` builds the same components as a React package. The first npm release is pending. See the [package guide](packages/ghost-ui/README.md) to build it locally and find import paths.

## Develop locally

Use Node.js 26 or later with npm.

```sh
./setup.sh
npm run dev
```

Open [localhost:3110](http://localhost:3110). Run `npm run verify` to check the docs, build the website, registry and import package, and run the tests. You can run these commands without an account or API key.

Component work can land in stages. Check the component page and linked examples before you adopt it. To contribute a fix or improve a component, create a branch and follow the [contribution guide](CONTRIBUTING.md).

To stage a registry for your domain, set `GHOST_REGISTRY_ORIGIN` before building. See [.env.example](.env.example).

[Architecture](CODE_DOCUMENTATION.md) · [Design principles](DESIGN_PHILOSOPHY.md) · [Report a vulnerability](SECURITY.md)

[MIT](LICENSE). Third-party assets carry [their own notices](THIRD_PARTY_NOTICES.md).
