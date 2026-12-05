---
name: ajay-alfred-design
description: Design and refine product interfaces for Ajay Alfred using his established preferences for visual hierarchy, consistent geometry, restrained surfaces, section navigation, and useful data interactions.
---

# Ajay Alfred's design guidance

Use this guide when designing or refining interfaces for Ajay. It captures
preferences established through actual product iterations, rather than a new
visual identity. Current user instructions and the product's design system take
precedence. Treat the measurements below as established defaults for this
project, not universal requirements for every interface.

## Design character

Aim for a calm, precise, practical interface with personality in small details.
Ajay values alignment, proportion, consistency, and clear visual hierarchy.
The result should feel composed and useful, with enough breathing room to read
comfortably and enough density to get work done.

Make the important thing obvious. Keep supporting information available without
making everything compete for attention. Favor subtle backgrounds, quiet
borders, restrained shadows, and deliberate accents over decorative effects.

Ajay notices small mismatches: a few pixels of extra top inset, a badge that
changes a row's height, or values that land at different positions across cards.
These are design issues to resolve, not details to wave away.

## Start with the existing product

- Inspect nearby components and comparable Settings pages before inventing a
  pattern. Reuse the existing buttons, badges, tooltips, icons, theme tokens,
  permission-aware controls, and layout helpers.
- Carry the same visual language across pages even when their content differs.
  Consistency means shared components, dimensions, and supporting patterns; it
  does not mean forcing settings forms into metric cards.
- Preserve real calculations, permissions, editing workflows, and drilldowns.
  Never invent metrics, comparison percentages, targets, or preview data just
  to fill a visual.

## Established geometry and type

| Element | Default in these project pages |
| --- | --- |
| Centered page width | `max-w-6xl`, shared by Summary and Rules |
| Outer card radius | 16px |
| Card padding | 12px, equal on every edge |
| Gap between cards | 16px |
| Icon-to-label gap in stacked scorecards | 8px |
| Section title bar | Fixed 64px height; transparent; no bottom divider |
| Section title | `text-lg font-medium`, matching sibling sections |
| Card labels, metadata, notes, dates | `text-sm` |
| Primary metric value | Larger, typically `text-3xl font-semibold` |
| Supporting metric values | Smaller and quieter than the primary value |

Use the actual token or computed geometry, not an approximation based on one
screenshot. Keep responsive layouts within the available content width rather
than choosing column counts from the whole viewport alone.

## Page structure and scrolling

- Give sibling regions their correct structural level. A right-side tool strip
  is a sibling of the entire main section, including its title bar, so it can
  reach the top without being obstructed by the toolbar.
- Use side navigation to select one section at a time. Keep selection linkable,
  preserve browser Back, and use horizontal navigation on narrow layouts.
- Keep the section title and its actions outside the body's scroll region.
  Scroll only the selected content below the title; keep the side navigation
  stationary. Reset body scroll when switching sections.
- Reserve scrollbar space and visual clearance so scrollbars cannot overlap
  cards. Keep header actions aligned with the content's right edge.
- Align the first navigation item with the visual center of the title bar.
  Give the navigation and title equal top breathing room.

## Headers, actions, and controls

- Put the title on the left and actions inline on the right. Keep title-bar
  height stable whether actions are present or absent.
- Avoid explanatory subtitles under page titles. Put longer explanations in a
  clearly labeled info tooltip beside the title when they are optional context.
  Essential warnings and permissions must remain visible.
- Use outline styling for ordinary title-bar action buttons. A primary CTA
  should be reserved for the action that actually deserves that emphasis.
- Preserve segmented controls as segmented controls. Changing action-button
  styling must not turn a time-interval switcher into separate outline buttons.
- Use a leading icon when it helps identify an action. An icon-only action must
  retain an accessible name and an understandable tooltip.
- Match top/bottom padding to side padding. Do not center a small header inside
  an unnecessarily tall wrapper that creates extra visible top inset.
- Center an icon, title/byline block, and trailing tag against the same axis.
  For a tightly coupled title and byline, remove extra margin and inspect line
  height and info-trigger height too; `gap-0` alone may not eliminate the gap.

## Cards and visual hierarchy

- Use the same theme surface across related cards, currently `bg-background`,
  with a subtle border and restrained shadow. Support both light and dark mode.
- In headline scorecards, put the identifying icon and label at the top left,
  and the large value at the bottom left. Keep icon and title close together.
- Give each multi-metric panel one clearly dominant metric. Supporting values
  should use smaller, quieter typography. Do not render every number as a
  headline.
- Place dominant metrics in the same position across sibling panels. Optional
  charts or split bars must not push a headline into a different row.
- Panels should match height within their row. Inside a panel, use consistent
  grid tracks so cells stretch into coherent shapes based on available space.
  Avoid fixing only one cell's height or leaving unequal neighboring cells.
- Place labels at the top left and values or visualizations at the bottom of
  their cells. Give a share-bar cell a visible title so it follows that pattern.
- Use two columns for larger KPI cards, charts, approval cards, and Insights
  panels, stacking when narrow. Small headline scorecards can fit more columns.
- Avoid decorative nesting. Use inner muted surfaces only to group meaningful
  content, such as the headline result versus its daily chart.
- Put ownership transfers and similarly consequential settings after ordinary
  access-management content.

## Tags, icons, and color

- Start with the design system's Badge/tag rather than recreating a pill.
  Apply only the semantic color or size adjustments the design needs.
- Use green for an on-target result and red for off-target. A small matching
  dot on the left makes a compact status tag easy to scan. Keep the text so
  color is not the only signal.
- Default to a compact tag size. Larger tags should not compete with titles or
  headline values. Do not add borders merely because a custom tag had one.
- Use quiet tinted icon tiles to identify content. Secondary informational
  icons are muted gray; reserve solid accent containers for stronger signals.
- For the established needs-input signal, use the hand icon in a circular
  accent badge with a white icon. Keep motion subtle, pause between loops,
  respect reduced motion, and set SVG sizing explicitly when inherited styles
  would override it. This is a specific attention pattern, not a default for
  unrelated icons.

## Data displays and explanations

- Prefer line charts for progress over time, as in Highlights. A KPI's existing
  daily bar display may remain when appropriate; give it useful interactions.
- Support hover and keyboard focus. Highlight the selected period and show its
  readable date, metric name/value, timezone, and incomplete-period status.
  For line charts, add a vertical guide aligned to the selected point.
- Explain calculations in an info tooltip beside the chart title. Read the
  actual aggregation code first: distinguish totals, snapshots, daily values,
  exclusions, missing data, and today's partial period.
- Keep real drilldown actions. A tooltip supplements access to underlying
  records rather than replacing it.
- Put the selected reporting date range beside the interval selector in the
  title bar. Use readable dates such as `Nov 29 – Dec 5, 2026 · UTC` instead of
  raw ISO strings in prose.
- Keep supporting text concise. Remove redundant bylines when requested;
  stack separate footer sentences on separate lines when it aids reading.
- Separators should define meaningful groups: for example, headline cards from
  trend charts, or core navigation entries from the next group. Do not apply
  dividers mechanically under every title.

## Collaborating with Ajay

- For a substantial new direction, propose a concrete layout first when asked.
  ASCII in chat is sufficient; do not generate images unnecessarily. Once the
  direction is approved, implement it and handle small refinements directly.
- Treat follow-up corrections as updates to the active design. The latest
  instruction wins: bottom left supersedes bottom right; 16px supersedes an
  earlier radius. Do not preserve discarded experiments as new defaults.
- Read each request at the right scope. “Outline buttons” means action buttons,
  not every interactive control. “Files” means the actual named project tab,
  not an unrelated file browser. Inspect before assuming.
- Prefer a small, accurate edit over speculative cleanup. Explain material
  choices briefly and report the actual result without claiming visual checks
  that were not performed.
- Follow the repository's verification rules. Small reversible styling changes
  do not automatically need tests, builds, lint, or browser verification.
  Use focused non-browser checks for behavior when needed. Required commit and
  push hooks still apply. This guide grants no publishing or messaging authority.
- End completed design tasks with “ALL DONE” and a concrete way to inspect the
  result, such as refreshing the affected section.
