# Ghost UI design skill

Apply this skill to every HTML, CSS, JS, and React design-system surface.

- Use shadcn semantic roles and independent status/data tokens. Never add raw color literals to components.
- Keep content text at 14px by default; reserve 16px+ for headings and intentional display type.
- Keep monospace text at the shared `--font-mono-scale` of its surrounding sans text (0.9 by default). Use the theme's mono size tokens for fixed-size UI text. Nested code inherits its monospace container size instead of shrinking twice.
- Use sentence case for headings and labels. Do not add tracking or all-caps styling to normal UI text.
- Use regular weight (`--font-weight-regular`, 400) and `--foreground` for control labels and primary content. Keep the same regular weight and use `--muted-foreground` for lower-priority text. Do not use font-medium or 500 weight. Actual page and section headings may use font-semibold; never use font-bold.
- Keep related label/description/action groups closer together than separate groups.
- Align icons to the first line of adjacent copy and give icon-only controls an accessible name.
- Hover color changes are immediate. Use motion only for state communication and respect reduced motion.
- Do not combine a visible border with a drop shadow on the same surface; use a line or elevation intentionally.
- Use the shared `.ui-radius-container` / `.ui-radius-inset` recipe for adjacent nested surfaces. Keep the outer baseline fixed at the theme radius; derive each inner radius by subtracting its actual padding and border, clamped at zero. The owner supplies that inset as `--ui-radius-inset`. Children cannot enlarge parents. Keep recipe defaults at zero specificity and retain the existing height-based control scale and independent content shapes. See `design-system/README.md` for composition and overrides.
- Opt in inset panels/media by their visual relationship. Buttons, inputs, avatars, chips, slider parts and repeated independent cards retain their own shape roles; DOM nesting alone does not make them concentric. See `design-system/concentric-corners.md` for the sourced decision guide.
- Sticky regions use a line to separate them from scrolling content.
- Every component documents default, hover, focus-visible, active, disabled, loading, empty, error, and overflow states where relevant.
- Base UI supplies accessible behavior. Ghost UI owns styling, copy, composition, and source distribution.
- The canonical component manifest defines the catalog. Only implemented Ghost UI source appears as installable.
- Review the rendered route and meaningful states in Orca's browser before acceptance.
