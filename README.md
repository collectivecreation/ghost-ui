# Ghost UI

Ghost UI offers 100+ React components for calm, welcoming interfaces. The design gives people room to think and helps them spot important actions. File uploads, signature fields, and editable grids are ready to reuse. Install from npm or add editable source with shadcn.

[Documentation](https://ghost-ui.com/) · [AI elements](https://ghost-ui.com/ai-elements/overview) · [UI components](https://ghost-ui.com/components/overview) · [Releases](https://github.com/collectivecreation/ghost-ui/releases) · [Contributing](CONTRIBUTING.md)

![Ghost UI components: calendar, chart, chat, data grid, diagram and kanban](assets/readme/ghost-ui-hero.png)

## Quick start

### Install the npm package

In a project with React and React DOM 19.2 or later in the 19.x series, run:

```sh
npm install @collectivecreation/ghost-ui
```

Save this as `MessageExample.tsx` and render `<MessageExample />` to display an assistant message.

```tsx
import { Message, MessageBody } from "@collectivecreation/ghost-ui/components/message";
import "@collectivecreation/ghost-ui/styles.css";
import "@collectivecreation/ghost-ui/components.css";

export function MessageExample() {
  return (
    <Message actor="assistant">
      <MessageBody>Your draft is ready.</MessageBody>
    </Message>
  );
}
```

[Package reference](packages/ghost-ui/README.md) · [Message examples and API](https://ghost-ui.com/ai-elements/message)

### Add editable source with shadcn

In a React and TypeScript project with shadcn configured, run:

```sh
npx shadcn@latest add https://ghost-ui.com/r/message.json
```

The registry adds the component, its styles, and declared dependencies. In the example above, replace the three package imports with the source import below. Use the UI alias from your `components.json` if it differs.

```tsx
import { Message, MessageBody } from "@/components/ui/message";
```

[Installation guide](https://ghost-ui.com/docs/installation)

## Explore the library

### Components

- **AI elements** cover chat, agent activity, and decisions users need to make during a run. [AI elements catalog](https://ghost-ui.com/ai-elements/overview) · [Streaming chat](https://ghost-ui.com/ai-elements/chat#assistant-stream-and-stop) · [Tool approval](https://ghost-ui.com/ai-elements/tool#approval)
- **UI components** cover everyday controls and larger workspace surfaces, from form fields and dialogs to data grids, charts, and calendars. [UI components catalog](https://ghost-ui.com/components/overview) · [Data grid](https://ghost-ui.com/components/data-grid) · [Calendar](https://ghost-ui.com/components/calendar)

### Library guides

See which components, data models, and helpers work together for a domain, from AI interfaces to forms, tables, and scheduling. [Library guides](https://ghost-ui.com/libraries/overview)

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

## License

Ghost UI uses the [MIT license](LICENSE). See the [third-party notices](THIRD_PARTY_NOTICES.md) for asset credits and terms.
