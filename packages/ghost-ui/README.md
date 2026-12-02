# @collectivecreation/ghost-ui

Ghost UI offers 100+ React components for calm, welcoming interfaces. The npm package provides imports for the same React components available as editable source from the [Ghost UI shadcn registry](https://ghost-ui.com/docs/installation#copy-source).

Install the package in a project with React and React DOM 19.2 or later in the 19.x series. Use the command for your package manager.

| Package manager | Command |
|---|---|
| npm | `npm install @collectivecreation/ghost-ui` |
| pnpm | `pnpm add @collectivecreation/ghost-ui` |
| Bun | `bun add @collectivecreation/ghost-ui` |
| Yarn | `yarn add @collectivecreation/ghost-ui @base-ui/react@1.8.0 @tanstack/react-table@^9.2.8` |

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

Render `<MessageExample />` to see “Your draft is ready.” in an assistant message.

Import `styles.css` first for tokens and the Base UI foundation. Import the structural CSS for the entry you use. Package JavaScript has no CSS imports and supports server rendering.

Use `@collectivecreation/ghost-ui/components/<name>` for one canonical component and its parts. These entries avoid unrelated optional dependencies. The broad `components` entry re-exports the complete family and may require those peers while bundling.

Root and component subpaths share the same owners and contexts. For example, a root `Field` can wrap a subpath `Input` without losing inherited appearance. Postcard lives at `@collectivecreation/ghost-ui/components/postcard` and in the `components` entry.

| Entry | Content | Additional optional peers |
|---|---|---|
| `.` | Core accessible controls | — |
| `./components` | Complete component family | Peers of the included owners; prefer component subpaths for selective adoption |
| `./theme` | Palette helpers | — |
| `./charts` | Chart and ChartToolbar | `@tanstack/charts@1.1.0`, `@tanstack/react-charts@1.1.0` |
| `./markdown` | Safe Markdown, Typeset, Snippet and Table composition | `react-syntax-highlighter`, `react-markdown`, `remark-gfm` |
| `./chat-runtime` | Neutral snapshot/capability contracts, command guards and external-store bridge | — |
| `./chat-runtime-react` | Optional native-hook/store/context bindings | React |
| `./chat-normalizers` | Pure native format projections; explicit unsupported parts and stable IDs | — |
| `./chat-adapter-ag-ui` | Subscribe to an existing native AG-UI client | Native client supplied by caller |
| `./chat-adapter-langchain` | Bind an existing LangChain React hook | Native hook supplied by caller |
| `./chat-adapter-eve` | Bind an existing Eve session hook | Native hook supplied by caller |
| `./chat-model` | SDK-free type contracts; no runtime imports | — |
| `./components/message-parts` | Canonical ordered-part view | `react-markdown`, `remark-gfm`, `react-syntax-highlighter` |
| `./conversation` | Components plus MessageParts and Markdown | Components and Markdown peers above |
| `./chat-adapter-ai-sdk` | Pure adapter for structural AI SDK message data | — |
| `./chat-adapter-tanstack` | Pure TanStack adapter | Typechecking uses `@tanstack/ai-client@1.1.0`, `@tanstack/ai-react@1.0.2` |
| `./calendar-core` | Pure date, event, lane and resource utilities | — |
| `./emoji-icon-picker` | Pure catalog, identity, search and category contracts | — |
| `./emoji-icon-picker-data` | Optional complete emoji catalog | — |
| `./emoji-icon-picker-react` | React catalog hooks | React |
| `./components/voice-indicator` | Voice state with an SVG fallback | `@react-three/fiber@9.8.2` and `three@0.186.1` for live rendering |
| `./audio` | AudioPlayer and AudioRecorder views, parts and hooks | `wavesurfer.js`; recorder format repair uses the declared `@fix-webm-duration` peers |

React, React DOM, Base UI, and TanStack React Table are required peers. Fonts, clsx and tailwind-merge are package dependencies. Install optional peers for the entry you import. The TanStack AI pins describe the tested type contract; the adapters import no SDK, React, transport or service at runtime.

CSS entries include `styles.css`, `components.css`, `conversation.css`, `markdown.css`, `typeset.css`, `postcard.css`, `charts.css`, `snippet-preview.css` and `full.css`. `conversation.css` includes Markdown, Typeset and components CSS once through imports. `full.css` combines the canonical styles with one token prelude.

Visual entries preserve client boundaries. Pure adapter entries remain ordinary ESM utilities. To rebuild the local output without packing it, run `npm run build:ghost-package` from the repository root.

For AI integrations, start with the [AI runtimes guide](https://ghost-ui.com/libraries/ai-runtimes). Protocol bridges share the same canonical views. Your application owns transport, persistence, permissions, and tool execution.
