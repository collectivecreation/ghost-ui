# Ghost UI

[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Editable React components for product interfaces, built on Base UI. Use individual controls, compose data-rich views, or build AI interfaces around your existing runtime. [Browse the documentation and gallery](https://ghost-ui.com).

Add a component to a project already configured for shadcn:

```sh
npx shadcn@latest add https://ghost-ui.com/r/message.json
```

```tsx
import { Message, MessageBody } from "@/components/ui/message";

<Message actor="assistant"><MessageBody>Your draft is ready.</MessageBody></Message>
```

The registry installs source and styles using your project's aliases. Import the installed token sheet once before component CSS. See [installation](https://ghost-ui.com/docs/installation) or [the import package](packages/ghost-ui/README.md).

## Develop locally

Use Node.js 26 or later with npm.

```sh
./setup.sh
npm run dev
```

Open [localhost:3110](http://localhost:3110). Run `npm run verify` to check the docs, build the website, registry and import package, and run the tests. No account or API key is required. To stage a registry for your domain, set `GHOST_REGISTRY_ORIGIN` before building. See [.env.example](.env.example).

[Contributing](CONTRIBUTING.md) · [Architecture](CODE_DOCUMENTATION.md) · [Design principles](DESIGN_PHILOSOPHY.md) · [Report a vulnerability](SECURITY.md)

[MIT](LICENSE). Third-party assets carry [their own notices](THIRD_PARTY_NOTICES.md).
