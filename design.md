# Saanjh — Design Specification

## Product

Saanjh helps people find good bakery and restaurant food that is available at the end of the day. Guests discover nearby listings, reserve a pickup, and see their saved meals add up. Food partners can review and add listings. The experience should feel like being welcomed into a thoughtful neighbourhood kitchen—not like browsing a discount marketplace.

## Creative direction

A contemporary neighbourhood dining journal: calm, tactile, and quietly confident. Take cues from the warmth and considered pacing of Noren Senigallia—natural materials, intimate hospitality, editorial typography, and food photography that feels close and human. Translate that mood into Saanjh’s own South Delhi identity. Do not reuse Noren’s name, logo, copy, imagery, or page composition.

**Signature:** an editorial serif headline paired with close-up, natural-light food photography. Keep surrounding controls and information clear and restrained so this is the memorable moment.

## Visual system

### Palette

Use the five core colors below. Keep surfaces matte and low-contrast; reserve the accent for emphasis and meaningful actions.

| Token | Value | Use |
| --- | --- | --- |
| Rice paper | `#f4f1e9` | Page and card surfaces |
| Ink | `#262620` | Main text and icons |
| Deep kitchen green | `#35483e` | Primary actions, navigation states, impact sections |
| Stone | `#e6e2d8` | Borders, quiet fills, dividers |
| Persimmon | `#b55037` | Small highlights, savings, and selected emphasis |

Maintain readable contrast when placing text on colored surfaces. Avoid adding new colors for decorative variation; use opacity and the semantic tokens in `app/globals.css` for subtle hierarchy.

### Typography

- **Display:** the system serif stack (`Iowan Old Style`, `Baskerville`, `Times New Roman`, serif) for key headlines and editorial statements.
- **Interface and body:** Geist Sans for navigation, controls, product details, and body copy.
- **Utility:** Geist Mono only for compact codes or tabular values where monospaced alignment helps.
- Use large, natural headline line breaks; keep body text comfortable to read, with a relaxed line height. Do not use display serif for dense interface labels.

### Shape, spacing, imagery

- Prefer square or lightly softened corners, thin stone dividers, generous whitespace, and simple flex-based alignment. Use cards only when grouping helps the task.
- Let photography carry warmth: real-looking pastries, bakery counters, packaging, and shared meals, photographed at table height with natural texture. Crop consistently and provide meaningful alt text.
- Avoid ornamental patterns, decorative statistics, gradients, and interface elements that do not help someone discover, reserve, or understand impact.

## Experience and page structure

### Discover

- A compact top bar identifies Saanjh, gives access to discovery, impact, partner tools, location, and the guest’s bags.
- The introduction communicates the second-chance food proposition and offers one clear action to browse tonight’s finds.
- Show community impact as supporting context, not as the dominant hero. Clearly distinguish live, verified values from sample or preview values.
- The discovery section provides search, category filters, and a vegetarian filter, followed by image-led listings.
- Each listing should make the essentials easy to scan: kitchen, item, area, availability, pickup deadline, current price, and original value. The rescue action opens a reservation flow.

### Reservation and bags

- The reservation dialog presents the selected item, pickup details, quantity, total, and clearly labelled contact fields.
- Keep the sequence focused: review the item, enter required details, reserve, then show a legible pickup confirmation and code.
- Bags collects confirmed reservations and gives a clear empty state with a route back to discovery.
- Clearly label preview-only reservations; do not imply that a sample reservation has been sent to a real business.

### Impact

- Explain food rescue in plain language and use a small number of meaningful, attributable measures.
- Make it clear which values are illustrative or locally calculated. Do not imply community-wide totals are verified when they are sample figures.

### Food partners

- Provide a partner overview with current listings, simple operational stats, and a clear add-listing form.
- Keep listing inputs labelled and validation understandable. Separate partner actions from the guest discovery flow.

## Interaction and motion

- Use short, subtle transitions for navigation, listing entrance, image hover, and dialog appearance. Motion should support orientation and feedback rather than decorate the page.
- Preserve keyboard access, visible focus, and disabled states. Dialogs need an accessible title, sensible focus behavior, and a clear close action.
- Respect `prefers-reduced-motion`; never make essential information depend on animation.
- On mobile, collapse the desktop navigation into the existing bottom dock, keep primary actions reachable, and avoid horizontal overflow in filters, listings, and partner tables.

## Responsive behavior

- **Small screens:** single-column introduction and listing flow, touch-sized actions, compact metadata, and a persistent bottom navigation.
- **Medium screens:** reduce outer gutters and let listing cards flow into fewer columns without compressing their details.
- **Large screens:** use generous margins and whitespace; keep content at a readable maximum width and allow photography to breathe.
- Check the discovery page, listing grid, reservation dialog, impact view, partner form, and partner table at narrow and wide viewports.

## Content voice

Warm, direct, and generous. Focus on delicious finds, neighbourhood kitchens, sharing, and a meal’s second chance. Avoid guilt, urgency that feels manipulative, and bargain-bin language. Keep pickup instructions and preview limitations literal and unambiguous.

## Implementation references

- Global palette, semantic tokens, typography hooks, and responsive styles: `app/globals.css`
- Site metadata and theme color: `app/layout.tsx`
- Marketplace views, reservation dialog, sample listings, and client-side interactions: `components/marketplace.tsx`
- Existing listing, impact, and reservation data is currently sample/client-side state. Treat it as demonstration behavior, not production persistence.
