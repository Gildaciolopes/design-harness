# Accessibility contract

Written in the screen spec before building; every stack implements the same table. The Maestro flows and the screen-reader QA gate read it. Labels are in the app's UI language (example in English here).

## Example (a list row, a bottom action, a confirm dialog)

| Element | Role | Label | Hint / value | Targets | Notes |
|---|---|---|---|---|---|
| Item check | checkbox / button | `Mark {name} done` | value: `done` / `not done` | 1 (the check) | Separate element from the row body |
| Item row body | button | `{name}, {qty} {unit}` | hint: `Opens details` | 1 (name + qty area) | Not merged with the check |
| Delete (swipe action) | button | `Delete {name}` | | 1 | Hidden from the reader until the swipe is revealed |
| Add list (toolbar) | button | `New list` | | 1 | Icon is decorative: no icon name in the label |
| Finish (bottom bar) | button | `Finish shopping` | value: `{total}` | 1 | |
| Confirm dialog action | button | `Yes, finish` | | 1 | Distinct from `Finish shopping` that opened it |

Rules: same text on every stack; one element per tap target; single-line labels (no `\n`); icons never in labels; unrevealed actions hidden on both platforms.

## Per-stack how-to

Names below are from memory of the public APIs; check docs for the exact signature and the minimum OS or package version before relying on one.

### SwiftUI
- Split vs merge: `.accessibilityElement(children: .ignore | .combine | .contain)`. `.combine` merges a row's children into one element (this is what broke the two-target row); use `.contain` (or no grouping, each control its own `Button`) to keep check and open separate.
- Set the text with `.accessibilityLabel("...")`, `.accessibilityHint`, `.accessibilityValue`.
- Decorative icon: `.accessibilityHidden(true)` on the `Image`.
- Unrevealed actions: `swipeActions` are exposed by the system as custom actions; do not duplicate them. For a custom hidden control use `.accessibilityHidden(true)` until it is shown.

### Jetpack Compose
- `Modifier.semantics { contentDescription = "..." }` to set the label; `Modifier.semantics(mergeDescendants = true) { }` merges children into one node, `Modifier.clearAndSetSemantics { ... }` drops children's semantics and sets new ones.
- Keep two targets separate: do not mark the parent `mergeDescendants`; give each clickable its own `Modifier.clickable(onClickLabel = ...)` and `contentDescription`. Note `clickable` merges its own descendants by default: split the row into sibling composables rather than nesting a clickable inside a clickable.
- Decorative icon: `Icon(contentDescription = null)`.
- Unrevealed actions: do not compose them until revealed, or apply `Modifier.clearAndSetSemantics { }` or `Modifier.semantics { hideFromAccessibility() }` (Compose 1.8+; older versions: the deprecated `invisibleToUser()`).

### Flutter
- `Semantics(container: true, label: '...')` makes a separate semantics node; `MergeSemantics(child: ...)` merges descendants into one; `ExcludeSemantics(child: ...)` removes a subtree from the tree.
- Keep two targets separate: wrap each control in its own `Semantics(container: true, ...)` and do not wrap the whole row in `MergeSemantics`; `ListTile` and `InkWell` may merge on their own, so check the semantics tree (`flutter run` with "Show semantics" via DevTools, or `SemanticsDebugger`).
- Decorative icon: `Icon(..., semanticLabel: null)` inside `ExcludeSemantics`.
- Unrevealed actions (`Dismissible`, hidden panels): `ExcludeSemantics(excluding: !revealed, ...)`.

### React Native / Expo
- `accessible={true}` on a view makes it one element and hides its children from the reader; leave it off the row container and put `accessible` + `accessibilityLabel` (or `aria-label`) on each `Pressable` instead.
- Role: `accessibilityRole` (or `role`); value: `accessibilityValue`; hint: `accessibilityHint`.
- Hide a subtree: `accessibilityElementsHidden` (iOS) and `importantForAccessibility="no-hide-descendants"` (Android); set both. RN 0.71+ also accepts `aria-hidden`.
- Swipe actions rendered off-screen stay in the tree: hide them with the two props above until revealed.

## Verify
- Dump each stack's tree and diff against the table: iOS Accessibility Inspector, Android `uiautomator dump` / Accessibility Scanner, Flutter semantics debugger, Maestro `hierarchy`.
- Maestro flows tap by the contract label (`tapOn: "Mark {name} done"` with the real name), so a stack with a different word fails the flow.
