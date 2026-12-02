# Ghost UI

Ghost UI is a React library for building conversations, agent interactions, and the product UI around them. AI elements and general UI components share the same theme tokens. Install the components you need as editable source with shadcn. [ghost-ui.com](https://ghost-ui.com/)

![Ghost UI components: calendar, chart, chat, data grid, diagram and kanban](assets/readme/ghost-ui-hero.png)

## Explore the library

### Components

- **AI elements** cover chat, agent activity, and decisions users need to make during a run. [AI elements catalog](https://ghost-ui.com/ai-elements/overview) · [Streaming chat](https://ghost-ui.com/ai-elements/chat#assistant-stream-and-stop) · [Tool approval](https://ghost-ui.com/ai-elements/tool#approval)
- **UI components** cover everyday controls and larger workspace surfaces, from form fields and dialogs to data grids, charts, and calendars. [UI components catalog](https://ghost-ui.com/components/overview) · [Data grid](https://ghost-ui.com/components/data-grid) · [Calendar](https://ghost-ui.com/components/calendar)

### Library guides

See which components, data models, and helpers work together for a domain, from AI interfaces to forms, tables, and scheduling. [Library guides](https://ghost-ui.com/libraries/overview)

## Use Ghost UI in your project

### Install your first component

From a React 19 and TypeScript project with shadcn configured, add Message.

```sh
npx shadcn@latest add https://ghost-ui.com/r/message.json
```

The registry adds the component, styles, and declared dependencies. Save this as `MessageExample.tsx` and render `<MessageExample />` on a page. Use the UI alias from your `components.json` if it differs from the default below.

```tsx
import { Message, MessageBody } from "@/components/ui/message";

export function MessageExample() {
  return (
    <Message actor="assistant">
      <MessageBody>Staging passed the retry check.</MessageBody>
    </Message>
  );
}
```

You should see “Staging passed the retry check.” in an assistant message. [Message examples and API](https://ghost-ui.com/ai-elements/message) · [Installation and setup](https://ghost-ui.com/docs/installation)

### Connect and customize

Pass your own data and callbacks to the AI views, or add an adapter for an existing runtime. Your application owns transport, persistence, permissions, and tool execution. Use theme tokens to adapt the visuals to your product. [Choose an AI runtime](https://ghost-ui.com/libraries/ai-runtimes) · [Styling guide](https://ghost-ui.com/docs/styling)

Use Ghost’s agent skills when extending your component set and documenting the result.

```sh
npx skills@latest add collectivecreation/ghost-ui --skill component-design --skill technical-writing
```

[Agent skills guide](https://ghost-ui.com/docs/skill/overview) · [Browse on skills.sh](https://skills.sh/collectivecreation/ghost-ui)

## Work in this repository

### Find the source

| Path | Contents |
| --- | --- |
| [`src/components/ui/`](src/components/ui/) | Component source, styles, and metadata |
| [`design-system/`](design-system/) | Shared theme tokens and design system references |
| [`apps/web/`](apps/web/) | Website, with [documentation content](apps/web/content/) and [interactive demos](apps/web/src/demos/) |
| [`registry.json`](registry.json) | Source registry metadata |
| [`packages/ghost-ui/`](packages/ghost-ui/README.md) | Buildable `@collectivecreation/ghost-ui` package from the same component source |

### Develop locally

Use Node.js 26, the version used in CI, with npm. From a fresh checkout, run the same install and verification steps as CI:

```sh
./setup.sh
npm run verify
```

To preview your changes, run:

```sh
npm run dev
```

Open [localhost:3110](http://localhost:3110). If that port is busy, use the URL Vite prints.

### Contribute

Start with [an open issue](https://github.com/collectivecreation/ghost-ui/issues) or report a reproducible bug. Focused component fixes, accessibility improvements, tests, and corrections to demos and docs are welcome. Propose new components or changes to public APIs in an issue before implementing them. See the [contribution guide](CONTRIBUTING.md) and [project governance](GOVERNANCE.md).

[Architecture](CODE_DOCUMENTATION.md) · [Design principles](DESIGN_PHILOSOPHY.md) · [Report a vulnerability](SECURITY.md)

### Install the npm package

`@collectivecreation/ghost-ui` provides imports from the same component source.

```sh
npm install @collectivecreation/ghost-ui
```

See the [installation guide](https://ghost-ui.com/docs/installation#package) for pnpm, Bun, and Yarn commands and the CSS imports.

## License

Ghost UI uses the [MIT license](LICENSE). See the [third-party notices](THIRD_PARTY_NOTICES.md) for asset credits and terms.
