---
name: technical-writing
description: Research, write and review accurate documentation for your own component set using Ghost UI’s clarity and structure. Use for component pages, setup guides, copyable examples and API reference.
license: MIT
---

# Technical writing

Help a capable reader choose, install, use and adapt what actually exists. Use the same method for maintaining a library, documenting a custom component and contributing to an open-source project. Apply the host repository’s tools and conventions. This skill is self-contained; Ghost’s documentation site, project scripts, design files and other skills are not required.

## Verify meaning before presentation

Read the current implementation, public types, direct consumers, styles and distribution metadata. Inventory real parts, prop values/defaults, callback payloads, state ownership and dependencies. Verify uncertain upstream behavior against the installed version. A competitor’s API or a design proposal does not prove the implementation supports it.

Identify the reader’s task and the kind of page they need. Write a minimal complete technical explanation and working example first. Resolve incorrect or missing information before polishing layout. A visual should explain something difficult to communicate in words or code; it must not carry essential setup instructions or replace an exact contract.

## Choose the structure for the job

Name the object and the reader's task before choosing the page structure. A component has a maintained reusable API and can compose other components. Its parts belong to that API. A block supplies a concrete task with content, state and actions. A template adds application structure and setup. A library groups related components, utilities and contracts. A pattern explains a reusable solution. An example demonstrates an implementation of any of these objects. Use the host library's object guide for shared definitions.

Keep one source for each example and link to it from related component pages, pattern guides and block catalogs. Variants, configurations and states describe supported choices and conditions. Give each demonstration a clear name and keep the page's API claims tied to its actual public exports.

A **component page** uses this sequence:

| Section | Reader question | Required content |
| --- | --- | --- |
| Preview | Is this the thing I need? | One working, recognizable task. |
| Design guidance, when useful | Which choice or composition fits? | Consequential alternatives and caller accessibility decisions; omit generic praise. |
| Installation | How do I obtain working source? | Real item/import, shared setup link and unusual dependencies. |
| Basic usage | What is the smallest usable composition? | Imports, required parts, labels and necessary data/state. |
| Structures | Which public parts belong where? | Real parent/child nesting, required/optional parts and caller content. |
| Examples | How does this decision change the result? | One meaningful decision/state with a working preview and matching source. |
| Integrations, when supported | How do I connect a runtime, SDK, library or helper? | Optional integration setup, contracts and working recipes; provider subsections. |
| API reference | What does the contract accept and do? | Exact types, defaults, requiredness, callbacks and ownership. |

Keep SDK, runtime, library and helper integrations in a top-level section before API reference, at the same heading level as Examples. Put provider-specific recipes one level below Integrations. Do not nest integrations under Examples. Preserve useful existing anchors when moving sections.

A **setup/how-to guide** starts with prerequisites and the intended result, then ordered steps, a way to confirm success and relevant recovery. A **concept guide** explains decisions and tradeoffs. A **library guide** teaches entry point, installation, data/state ownership, integration, customization and troubleshooting; link component pages for appearance. An **API reference** starts with exact inputs, outputs and behavior. Do not force component previews or the component section sequence onto these other page types.

Write design guidance as a decision: use this component when a named task or constraint applies, and name the closest alternative when it prevents a likely mistake. For example, independent submitted choices, an exclusive choice and an immediately applied setting need different controls. Verify the library's actual owners before naming them. Describe anatomy through public context and nesting; a portal's DOM location can differ from its React owner. Keep headings in a logical hierarchy and preserve useful existing anchors.

## Make examples complete and useful

Admit an example only when it teaches a caller decision, composition or meaningful state. Group ordinary size/value variations; give distinct behavior its own example. A different business title is not a new variant. Full workflows belong in product compositions.

Show the actual public anatomy. Do not invent Root parts or wrappers to make pages look uniform. A leaf can use a sentence. Compound parts need valid nesting; explain portals/context when they affect usage. Repository file trees do not describe public anatomy.

Use one part per structure node. Write each public identifier in full, including its component prefix: `Dialog.Title`, `AudioPlayer.PlayPause`, or `ComposerInput`. Keep the source API's dot notation or named export; do not rename an API to make it look uniform. Put optionality and short explanations in parentheses. Split shorthand chains and alternatives into separate nodes with real nesting. Keep a convenience composition separate from the manual parts it renders internally.

For a prop-only component, name visual slots with the component prefix and map them to the real input: `BannerTitle (title prop)` or `BannerDescription (children slot)`. Render these as plain structural labels, not code identifiers, and state that they are not extra exports. Capitalize descriptive labels and clearly mark caller-owned content. Never present a private wrapper, native `li`, data model, or slot label as an importable component.

Example headings must work when read alone in a table of contents. Use a short component/variant/decision label: “Progress clock states”, “Progress circle composition”, or “Carousel dot placement”. Replace bare or repeated “States”, “Composition”, “Basic”, or “Sizes”; keep already specific task headings. Avoid mechanically repeating parent words. Preserve existing explicit anchors, and add the old anchor when renaming an automatically generated heading. Use heading levels for hierarchy, not smaller visual text; documentation headings must not be smaller than the surrounding description.

Copyable code must reproduce the rendered configuration, including imports, state, fixture data, helpers and necessary CSS. Use the real component owners for controls. Avoid private demo imports, missing dependencies, placeholder install hosts and unsupported props. Label JSX as JSX; do not imply TypeScript guarantees for untyped examples.

Prefer an existing convenience composition for ordinary use; show lower-level parts when customization is the lesson. Keep thumbnail-only refs and fixture modes outside the main example's authored path. Preserve explicit open states, real event handling and necessary error feedback. Simplify the authored composition before adding compiler transformations.

Explain style setup accurately. Shared theme tokens define values; component styles own structure, variants and states; task examples own content layout. Documentation owns its stage and source controls. Colocated CSS and utility classes are both valid choices. Example styles must not repair broken component defaults, and installed components must not require the documentation application.

Format readable JSX with clear nesting and attributes. Keep imports contiguous within meaningful groups and preserve side-effect order, especially CSS defaults and overrides. Comments explain a non-obvious reason. Name example files for the component/task and include every referenced stylesheet or asset. A deliberately incomplete excerpt should identify its omissions and should not be offered as a complete copy-and-run recipe.

Name which values and side effects the caller owns. Explain controlled state through the value → callback → caller update cycle. Keep approval, execution, pending, error, cancellation and completion distinct. Describe native attributes, refs and render composition only where the implementation supports them.

For API rows, state what changes, the exact payload and who updates the value. Distinguish a declared default from a value computed from other props, a required part from an optional one, and an unsupported combination from a missing example. Link exhaustive upstream contracts at the supported version boundary. For optional SDK integrations, distinguish native capability, supplied data and outbound commands; a callback does not prove execution or persistence.

## Write clearly

Use sentence case, active voice, familiar words and consistent exact identifiers. Lead with the task and common path. Explain an unfamiliar term once, through an action or a linked definition. Use short connected paragraphs; lists serve parallel choices or ordered steps, and tables serve real comparisons.

| Prefer | Avoid |
| --- | --- |
| “Pass value and update it in onValueChange to keep selection in your app.” | “Leverage controlled mode.” |
| “The caller saves the setting. Keep the previous value if saving fails.” | “The switch securely persists your setting.” |
| “Use Link to navigate to another page.” | “Simply use this powerful, accessible component.” |

Remove repetition, generic praise, implementation history and captions that restate visible labels. Respect readers who know design but are new to React, or know React but are new to the interaction. Precision does not require jargon. Keep a limitation when removing it would create a false promise.

Distinguish requirements, recommendations and optional choices. Put selection advice in guidance and exact types/defaults in reference. Describe migrations with the affected public import/prop and a concrete before/after path. Version external comparisons; limit superiority claims to demonstrated results. Preserve native semantics and accessible names, and state caller keyboard/focus responsibilities without promising untested assistive-technology support.

## Review the result

Review in two passes: truth against source, then clarity and repetition. Verify names, props/defaults, callbacks, dependency versions, public imports and install identities. Compile executable examples, resolve local links/anchors and test the actual installation when distribution changes. A heading check cannot establish accurate content.

Check the emitted recipe, not only its authoring wrapper. Keep displayed code, CSS, filenames and downloads synchronized. Formatting must preserve directives, licenses, JSX text meaning and runtime values. Inspect resolved package inputs when checking demo isolation; a bundled file can hide its original paths. Reuse existing checks and size proof to the actual change. Matching hashes prove synchronization, not usability or visual correctness.

For a component page, make six editorial judgments: useful summary; consequential guidance or justified omission; valid anatomy; meaningful configurations; exact API; clear writing. For other guides, check whether the intended reader can complete the stated task from the page alone.

Record the specific decision and its source evidence for each judgment. Map meaningful configurations to examples or justify grouping/omission; do not expand every value into a Cartesian-product gallery. A review becomes stale when its document, reviewed owners or governing guidance changes. Preserve prior evidence and supersede it only after a real review. A compiler, heading check or repeated checklist sentence cannot make those judgments.

Inspect the changed rendered result when layout or interaction changes. Keep visual verification and human acceptance distinct from editorial/source checks. Name unknown boundaries honestly; do not turn a successful build into a claim that every example works.

Further reading: [Ghost writing conventions](https://ghost-ui.com/docs/skill/technical-writing), [Diátaxis](https://diataxis.fr/), [Google Technical Writing](https://developers.google.com/tech-writing/one/words), [Google code samples](https://developers.google.com/style/code-samples) and [WAI APG](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/). Ghost’s component page order is a project convention, not a universal documentation template.
