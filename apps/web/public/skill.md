---
name: component-design
description: Design, build, and review reusable React components with calm visuals and explicit APIs. Use for component contracts, composition, variants, interaction states, previews, or library extensions.
license: MIT
---

# Component design

Help the user extend their own component set with calm, clear interfaces and composable contracts. Follow the host repository’s instructions, installed components and theme; Ghost-specific choices below apply when adopting Ghost’s conventions. This skill is self-contained: it does not install React components or require Ghost’s internal tooling, a sibling skill, Paper, a particular coding agent or a hosted runtime.

## Start with the task and evidence

1. State the caller’s job and the smallest result that demonstrates it. Find the existing component, utility, token and composition before adding a public name.
2. Choose composition, an extension of the current owner, or a new component with a distinct reusable job. A different product title or an extra example does not create a component variant.
3. Read the current source, types, styles and a real consumer. Verify uncertain behavior with the installed upstream documentation. A competing API is research, not proof that Ghost supports it.
4. Pin inputs, defaults, callbacks, state ownership and relevant failure states before polishing appearance. Use a visual prototype only when it helps settle a visual or interaction decision.

When an interaction is uncertain, research the actual action sequence before multiplying states. Distinguish what was observed, what to adopt, what to challenge and what remains unknown. Download counts and a familiar screenshot do not prove how editing, reordering or recovery works. Compare current primary sources before claiming an advantage; name the demonstrated improvement and its tradeoff.

## Keep one owner for each job

Use Component for a maintained reusable UI API, including AI interfaces. A component can compose primitives and other components. Parts belong to its public composition. A primitive supplies focused behavior or structure and can also expose a public component API.

A block assembles components with task-specific content, state and actions. A template adds application structure and setup. A library groups related components, utilities and contracts. A pattern describes a reusable solution. Components, blocks and templates can implement it. An example demonstrates any of these objects. Keep one example source and link to it from related pages. Variants, configurations and states describe the object's supported choices and conditions. Theme tokens supply shared visual values.

Compose the actual Button, Field, Collapsible, Spinner/Loader, Progress and other installed owners for their jobs. Confirm their exact exported names. An import alone does not establish reuse if parallel markup or behavior remains. Do not copy private classes to imitate another owner.

Keep reusable UI separate from business content, transport, persistence, approval policy and tool execution. A product workflow can compose components without moving its policy into them. Ghost calls its expandable work-history building block Activity; do not create a parallel Trace owner for the same job.

Choose semantics by the actual job. A text input, its label/error Field, an adorned InputGroup and a form have separate responsibilities. Free text with suggestions and selection from known options may require different owners. A conversational approval component does not automatically fit an ordinary settings confirmation.

Keep a small new component local until another caller needs its contract. Use the host’s file layout, direct imports and export conventions. Component styles belong with the component, not in documentation CSS. When distributing source, include structural styles and transitive dependencies; test the actual public entry in a separate consumer.

## Define an explicit API

- Preserve native attributes, accessible names, refs and supported render composition. Native semantics and the installed behavior primitive come before custom keyboard logic.
- Separate independent decisions such as size and hierarchy. Use finite values for mutually exclusive choices; avoid booleans that can contradict each other and props for individual CSS declarations.
- Name exact defaults and callback payloads. For controlled state, the caller passes the value and handles the change request; for uncontrolled state, the component retains its local interaction state. Do not silently switch ownership.
- Expose meaningful lower-level parts when custom composition needs them. Convenience compositions must use those same parts.
- Preserve caller IDs, ordering, cancellation and unknown state. A callback does not prove a capability is available; approval does not prove execution; stream end does not prove success. Show a percentage only when the total is known.
- Before a breaking change, enumerate affected callers, exports, distribution, examples and docs. Migrate all affected sites without creating a competing implementation.

Tie state lifetime to the underlying data. Filtering or collapsing an item does not delete its edit draft; pending/error recovery should retain the user's work. Clear a draft on actual removal or an explicit reset. Bind async results to the current query, item or context so stale work cannot overwrite a newer choice. Keep native validity, ARIA, visible errors and submitted values consistent through partial input as well as completed values. Keep live status regions mounted while their messages change.

For AI interfaces, keep SDK-free data contracts and React views separate from optional runtime adapters. The application owns side effects. React UI remains React; runtime independence is not framework independence. Type adapters against actual installed SDK versions.

## Match the craft

Use the installed theme’s semantic colors, type roles, spacing, control sizing, radius, motion and focus tokens. Inspect the current token definitions rather than inventing a second palette or hardcoding remembered values.

- Under Ghost’s conventions, use regular 400 interface text, including headings. Establish hierarchy with size, color and space; suppress browser heading weight through the existing theme role. Give the main next action enough emphasis; quieter supporting actions still need readable labels.
- Keep inline code optically smaller than its surrounding prose, especially inside a badge. Apply the theme's monospace scale and a further one-pixel optical reduction through the shared inline-code role; do not replace an existing reduction with a larger size. Nested code inherits once. Source blocks keep their canonical code role, with matching glyph and line-number fonts. Inspect actual highlighted text and cold/mobile rendering, not just a wrapper's computed size.
- Preserve comfortable text/control padding and visible keyboard focus. Inspect the whole composition before measuring a detail. A highlight touching its label or a flat compound hierarchy is a defect even when a numeric check passes.
- Derive nested corners only inward: keep the existing outer baseline fixed, then inner radius equals outer radius minus actual padding and border, clamped at zero. Children cannot enlarge parents. Use the shared recipe with zero-specificity defaults, and verify painted corners and gaps. Follow the installed height/radius scale for controls.
- Apply concentricity to explicit inset surfaces, not every descendant. Independent buttons, inputs, avatars, slider parts and repeated cards keep their own shape roles.
- Reuse the theme’s nested-corner recipe, including padding and border in the inset, and inspect the painted child rather than only its wrapper. Use shared glyph size/stroke roles and align content icons to the first text line. Read explicit size props on every visible branch before claiming composed controls inherit the same defaults.
- Keep hover, focus, persistent selection and open state distinct. Ghost menus use a checkmark for selection and backgrounds for hover, keyboard focus and an open submenu.
- Ghost cards darken their existing border for hover and keyboard focus; preserve their geometry. Other controls keep their own visible focus treatment. Shared tokens do not authorize a new focus grammar in each consumer.
- Sticky regions are transparent at rest and share the surrounding surface by default. When content scrolls beneath or past them, show a shared-token border on the content-facing edge (bottom for headers, top for footers); remove it on return to rest. Preserve explicit surfaces such as sidebars, tinted action footers and table headings. If content passes behind the region, use the surrounding surface while floating to prevent bleed-through. Track the actual local scroll container, including restored positions. Keep text clear of the divider and geometry stable; apply the state immediately without decorative motion. Reuse the shared owner across overlays, preserve caller handlers, refs and native gestures, and verify rest → scrolled → rest.
- Use the canonical moving-background owner only where continuity makes a peer group easier to follow. Motion explains change, supports interruption and respects reduced motion.
- Keep native semantics, labels, contrast and error associations intact. Do not claim broad accessibility or production readiness from appearance alone.

In Ghost product examples, use the actual Avatar owner with stable DiceBear Dylan identities for humans and Gaze for AI, plus an appropriate AI indicator. Preserve caller photos and intentional fallback examples; generated faces are example content, not a network requirement on every consumer.

Theme tokens own shared meaning. Component CSS owns structure, variants and interaction states. Caller wrappers own product layout. Use supported variants/composition before adding overrides. Do not reach into another owner’s private selectors or repair the default component from a demo stylesheet.

Before editing shared CSS, capture a baseline, identify exact rules and preserve unrelated work. Use contextual patches or exact parsed nodes; inspect each rule’s media/theme ancestry as well as its text. A unique root selector can still sit inside a media query. Review the complete diff and preserve unaffected declarations, order and context before projecting outputs. Stop on unexplained rule loss. Syntax and equal generated hashes do not establish preservation.

For distribution, follow the complete dependency and stylesheet graph, including owners used only transitively. Preserve style import order and bundler side-effect declarations. Verify the actual public entry in a clean host without docs styles; source/registry parity does not prove the package contains every required stylesheet.

## Show the actual result

Use one believable task as the main example. Give meaningful independent decisions and states a purpose and a working example; do not generate every prop permutation. Keep business content and fixture state in the example. The copyable source must produce the preview, including necessary data, helpers, imports and example CSS.

Show the task through the control. Avoid captions that restate it, external controls that duplicate existing affordances, inert actions and fabricated success. Keep necessary pending/error feedback and accessible names. Distinguish a focused component preview, its thumbnail at the real destination size, and a complete product block. A fixture is illustrative until the real action/result is verified.

For a component page, use Preview → Design guidance when useful → Installation → Basic usage → Structures → Examples → API reference. Structures show exact public nesting and distinguish caller slots from importable parts. Setup guides and technical reference follow their reader’s task instead. Resolve technical accuracy first; use visuals to explain appearance, anatomy or interaction when needed. Use the separate technical-writing skill when available for detailed documentation work.

## Verify and finish

Choose proof from the changed contract and risk: actual common consumer, keyboard/focus behavior, controlled updates, pending/error/empty/long states, affected viewport or clean installation. Do not run a full catalogue review for a local correction. Fix connected defects as one outcome and inspect the current rendered result.

Check source claims and compile executable examples. For delivery changes, verify actual installed imports and styles. State untested boundaries; do not replace product judgment with build success, file counts or screenshots of a different state. Keep human acceptance separate from your verification. Stop when the requested job is demonstrated and no relevant defect remains.

Use the host’s approved browser and ownership rules for live checks. DOM tests cannot establish intrinsic widths, real focus/scroll behavior, stable paint or motion feel. Inspect the whole current composition and the affected transition; a static final frame cannot prove an entering overlay stays visible. Add narrow, reduced-motion or long-content checks only when the change creates that risk. Prose-only edits need text and reference review, not a component acceptance cycle.

Further guidance: [extend the library](https://ghost-ui.com/docs/extending), [styling](https://ghost-ui.com/docs/styling), [UI architecture](https://ghost-ui.com/docs/ui-architecture) and [technical writing](https://ghost-ui.com/docs/skill/technical-writing).
