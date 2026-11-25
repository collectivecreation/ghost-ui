# Concentric corners: when to use them

Concentric corners share a center. “Adaptive concentric corners” is a useful description when the child responds to its container and inset; it does not imply animation. Apple distinguishes fixed shapes, capsules and container-relative shapes. They coexist in one interface. [Apple design-system presentation](https://developer.apple.com/videos/play/wwdc2025/356/).

The decision is about **shared visual edges, not DOM nesting**. Use concentric geometry when a surface acts as an inset liner, cover or panel following another surface. Independent content and controls keep their own shape roles.

“Optical roundness” describes the broader visual balance of nested corners. A card placed below a text label may align with the parent's side/bottom curves without sharing its top corner centers. Call that an inset-corner recipe rather than claiming all four corners are literally concentric. This geometric distinction is why per-corner opt-in matters.

## What is standardized

CSS defines a box’s inner border and content curves by subtracting border and padding, with zero as the lower bound. It does not automatically assign that radius to arbitrary descendants; `border-radius` is not inherited. For uniform circular corners and equal insets:

`inner radius = max(0, outer radius − actual edge inset)`

Include a border once when measuring from the outer border edge. With unequal horizontal/vertical insets, calculate the corresponding corner axes separately rather than substituting one average. Browsers can also reduce oversized radii to fit small boxes, so inspect the painted result. [CSS corner geometry and fitting](https://www.w3.org/TR/css-backgrounds-3/#corner-shaping).

Ghost’s **12px outer baseline and inward-only dependency** are our product policy. There is no universal industry requirement that all surfaces use 12px. Fluent and Material assign different shapes to different component roles. [Fluent shapes](https://fluent2.microsoft.design/shapes/), [Material shape theming](https://developer.android.com/develop/ui/compose/designsystems/material3#shape).

## Use it for these relationships

| Relationship | Treatment |
| --- | --- |
| A padded cover following a card’s frame | Derive its adjacent corners from the card’s actual inset |
| LayerCard’s inset primary surface | Derive from the fixed outer layer, including padding/border |
| A full-bleed image under a card’s top border | Match the top inner corners; leave its internal bottom edge square |
| A panel hugging the bottom of a rounded window | Adapt the adjacent bottom corners; the top may stay independent |
| A joined control group | Compose its outside corners and internal joins as one group |

Apple explicitly supports mixing fixed and concentric corners on the same shape. A native minimum/fallback can keep a child rounded when strict concentricity no longer applies; it does not justify enlarging the parent. Ghost uses a zero clamp for explicitly concentric inset surfaces. [Apple’s corner modes and examples](https://developer.apple.com/documentation/swiftui/concentricrectangle).

## Keep these independent by default

| Element | Reason |
| --- | --- |
| Buttons, icon buttons and inputs | Keep their control-size and interaction contract |
| Checkboxes, radios, switches and slider thumbs/tracks | Geometry expresses the control and its state |
| Avatars, status dots, badges and chips | Preserve identity and shape meaning |
| Repeated task cards, tiles and list items | They are separate objects, not a liner around the parent |
| Message bubbles within a Chat window | Each bubble owns its shape; the window does not reshape it |
| Floating menus, tooltips, popovers and dragged items | Use their surface role, not the triggering control’s corners |
| Logos, illustrations and chart marks | Preserve their intentional geometry |

This is Ghost’s application of role-based shapes, rather than an industry-mandated list. Fluent explicitly differentiates avatar circles, track/channel pills and rectangular controls; Material permits component-specific shapes. A tightly fitted custom button can opt into a surrounding shell’s geometry, but nesting alone is not that opt-in. [Fluent](https://fluent2.microsoft.design/shapes/), [Material](https://developer.android.com/develop/ui/compose/designsystems/material3#shape).

## Do and don’t

| Do | Don’t |
| --- | --- |
| Fix the parent baseline, then calculate inward | Increase the parent to preserve a minimum child radius |
| Bind the inset to actual padding and border | Assume every gap equals a global spacing token |
| Opt in the painted surface and relevant corners | Apply a descendant-wide radius reset |
| Give standalone components their own fallback | Let an unrelated ancestor’s custom properties reshape them |
| Allow a strict inset radius to reach zero | Turn an independent control square because its container is large |
| Check small sizes, clipping, focus and pointer targets | Treat a computed CSS value as visual acceptance |
| Keep shared defaults at zero specificity | Let import order erase the component’s inset |

Keep focus treatment tied to the focused control. Avoid blanket clipping that cuts off focus, shadows or floating content. For connected groups, avoid unnecessary rounded seams; Fluent calls out awkward gaps at joins. [Fluent guidance](https://fluent2.microsoft.design/shapes/).

## Application to the current Ghost repair

Card, Chat, Kanban lanes, MessageScroller’s Chat container, SnippetPreview’s LayerCard, ToolApproval’s Card and LayerCard retain the 12px theme baseline. Their nested controls do not inherit a new shape automatically. LayerCard Primary and opted-in card media use inward geometry. Kanban task cards remain independent; moving a task between lanes must not silently change its shape.

The confirmed Message decision keeps bubbles, attachment cards and +N tiles independently at the 12px baseline across every sender. Concentric geometry applies only inside an attachment: a full-bleed cover is 11px after its 1px border; a padded preview cover is 3px after 8px padding plus a 1px border. This supersedes the earlier bubble-to-attachment 12→4→0 recommendation. The containing bubble never changes the attachment's identity or shape.

## Evidence and limits

Primary sources confirm the geometry and the coexistence of independent shape roles. The exact Ghost component mapping is design judgment. The sources do not establish one universal pixel threshold for when two surfaces must be concentric. Emil’s visual-craft guidance supports inspecting the whole composition; it is not a normative radius specification. This research is not rendered acceptance of the implementation.
