---
name: ghost-ui
description: Use Ghost UI in an existing React app. Activate when adding or customizing Ghost UI components, building interfaces in a project that already uses the package or Ghost UI registry, or migrating an existing interface to Ghost UI.
---

# Ghost UI

Use the Ghost UI components already available in the project. Keep product behavior and design conventions intact while giving the app a working, accessible implementation.

## Identify the setup

1. Read the closest package manifest, lockfile, entry point, and an existing screen. Look for imports from `@collectivecreation/ghost-ui` and for copied Ghost UI files under the aliases in `components.json`. A `components.json` file by itself does not identify the library.
2. If the app uses the npm package, check the installed version’s exports and declarations before choosing a per-component import. Use the project’s package manager. Follow the [installation guide](https://ghost-ui.com/docs/installation) to load the package styles once in the app’s entry point or root layout.
3. If the app uses registry source, inspect the local component before adding anything. Its local props and changes take precedence over the latest docs. Add missing files with the project’s shadcn CLI using the exact Ghost UI registry URL shown on the component page. Review file conflicts and ask before overwriting local code. Keep the existing UI alias and theme.
4. If neither setup is present, use the package for a standard installation or the registry when the user wants to own the component source. Confirm React compatibility against the installation guide. Ask before upgrading React or changing the project’s tooling.

## Choose and compose

- Start with the [component catalog](https://ghost-ui.com/components/overview) or [AI elements](https://ghost-ui.com/ai-elements/overview). Read the relevant component’s usage, API, and a working example. Use [Ghost UI’s AI-readable index](https://ghost-ui.com/llms.txt) when browsing from an agent.
- Match the control to the task. Use a Calendar to show or edit events and a Date Picker to enter a date. Use the documented compound parts and their order. Keep dialogs labelled, and preserve the primitive’s keyboard and focus handling.
- Implement product state and side effects in the screen or a local wrapper. Preserve callers’ public props and exports when migrating a component. Keep app data, validation, permissions, and asynchronous states connected.
- Customize with documented variants, then scoped classes or CSS custom properties from the [styling guide](https://ghost-ui.com/docs/styling). Keep package files in `node_modules` untouched. Keep local registry diffs scoped so future updates can be reviewed.
- For example, if an existing settings screen needs a destructive-action confirmation, inspect its existing Button import and read the Alert Dialog example. Keep the save/delete logic and loading state in the screen, then compose the documented trigger, title, description, cancel, and confirm controls.

## Verify and report

Run the project’s type checker and relevant tests. Exercise the changed screen at a narrow width and with keyboard, including focus return for overlays. Check dark mode and reduced motion when the change affects them. Report what you changed, how to try it, and any check you could not run. If the installed version lacks a documented API, say which version and use its supported API or ask before upgrading.
