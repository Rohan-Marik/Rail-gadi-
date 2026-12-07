# RailGaadi — Design System & UI/UX Guidelines

**Version:** 1.0  
**Design Direction:** Apple Maps × Linear × Stripe × Arc Browser  
**Default Theme:** White  
**Map Theme:** Dark  
**Platform:** Responsive Web Application

---

# 1. DESIGN PHILOSOPHY

RailGaadi should feel like a premium, modern travel product.

The interface should combine:

- Apple's simplicity and spatial clarity.
- Linear's precision and information hierarchy.
- Stripe's clean data presentation.
- Arc Browser's thoughtful interactions.
- Apple's Maps-inspired geographical experience.

## Core principles

1. Minimalism over decoration.
2. Information clarity over information density.
3. Smooth interactions without unnecessary animation.
4. Consistent spacing and alignment.
5. High-quality typography.
6. Strong visual hierarchy.
7. Responsive design from the beginning.

The map should be the visual centerpiece of the tracking experience.

---

# 2. COLOR SYSTEM

## 2.1 Primary Interface Palette

| Token            | Hex     | Usage               |
| ---------------- | ------- | ------------------- |
| Background       | #FFFFFF | Main background     |
| Surface          | #F8FAFC | Secondary surfaces  |
| Surface Elevated | #FFFFFF | Cards and popovers  |
| Primary          | #2563EB | Primary actions     |
| Primary Hover    | #1D4ED8 | Hover               |
| Text Primary     | #111827 | Main text           |
| Text Secondary   | #64748B | Secondary text      |
| Text Muted       | #94A3B8 | Supporting text     |
| Border           | #E5E7EB | Borders             |
| Success          | #16A34A | On-time status      |
| Warning          | #D97706 | Delayed status      |
| Danger           | #DC2626 | Errors              |
| Info             | #0284C7 | Informational state |

## 2.2 Map Palette

The map should use a dark geographical theme.

| Element           | Color   |
| ----------------- | ------- |
| Map background    | #111827 |
| Land              | #182334 |
| Water             | #101D30 |
| Road              | #334155 |
| Completed route   | #22C55E |
| Remaining route   | #64748B |
| Train marker      | #F8FAFC |
| Current station   | #3B82F6 |
| Secondary station | #94A3B8 |

Map colors should maintain adequate contrast with the route and markers.

---

# 3. TYPOGRAPHY

Recommended font: **Inter** (Fallback: `system-ui`, `-apple-system`, `sans-serif`)

| Element         | Size | Weight |
| --------------- | ---- | ------ |
| Main heading    | 32px | 700    |
| Section heading | 24px | 650    |
| Card heading    | 18px | 600    |
| Body            | 14px | 400    |
| Secondary text  | 13px | 400    |
| Caption         | 12px | 400    |
| Large metric    | 30px | 700    |

Use tabular numerals (`tabular-nums`) for train numbers, time, distance, temperature, and journey statistics.

---

# 4. SPACING SYSTEM

4px spacing scale:

| Token | Value |
| ----- | ----- |
| xs    | 4px   |
| sm    | 8px   |
| md    | 12px  |
| base  | 16px  |
| lg    | 24px  |
| xl    | 32px  |
| 2xl   | 48px  |
| 3xl   | 64px  |

Page padding: Desktop 32px, Tablet 24px, Mobile 16px.

---

# 5. BORDER RADIUS & SHADOWS

## Border Radius

- Small button: `8px`
- Input: `10px`
- Card: `14px`
- Large card: `18px`
- Modal: `20px`
- Badge: `999px`

## Shadows

- Small: `0 1px 3px rgba(15, 23, 42, 0.05)`
- Medium: `0 8px 24px rgba(15, 23, 42, 0.08)`
- Large: `0 16px 48px rgba(15, 23, 42, 0.12)`

---

# 6. APPLICATION LAYOUT

## Desktop

- Fixed collapsible 240px left sidebar on white background with subtle right border.
- Compact top header with search and settings.
- Central main content area.

## Mobile

- Compact top header.
- Full-width content.
- Bottom navigation.
- Full-screen map and bottom-sheet information panels.

---

# 7. DASHBOARD DESIGN

- Hero title: `"Where is your train going?"`
- Subtitle: `"Track your journey, explore the route and stay informed."`
- Search placeholder: `"Enter train name or number..."`
- Favourite trains: compact cards with train number, name, source → destination, running status, last updated time.
- Recent searches: compact list with quick-open and remove actions.

---

# 8. LIVE TRACKING DESIGN

- Desktop: Two-column composition (Left: Journey header, Map ~60-70% workspace, Route timeline; Right: Current station, Next station, ETA, Distance remaining, Delay information).
- Mobile: Compact journey header, map-first layout, bottom information sheet, horizontally scrollable statistics.

---

# 9. ANALYTICS DESIGN

Top row KPIs, middle Elevation & Delay charts, bottom Station arrival history & Journey summary.

---

# 10. SMART TRAVEL COMPANION DESIGN

Weather cards (Current station, Next station, Destination) and Geographical Discoveries category filter chips with contextual detail drawer.

---

# 11. COMPONENT DESIGN GUIDELINES

Primary, Secondary, Ghost, Icon buttons; white bordered cards without nesting; visible input labels with inline validation; concise non-color-only badges.

---

# 12. ANIMATION SYSTEM

Framer Motion durations: Button 120ms, Hover 150ms, Dropdown 180ms, Modal 220ms, Page/Card 250ms. Respect `prefers-reduced-motion`.

---

# 13. RESPONSIVE BREAKPOINTS

- Small mobile: `< 480px`
- Mobile: `480–767px`
- Tablet: `768–1023px`
- Desktop: `1024–1439px`
- Large desktop: `>= 1440px`

---

# 14. DARK MODE

Application defaults to white. Map remains dark in all themes.

---

# 15. ACCESSIBILITY

WCAG 2.2 AA compliance, keyboard navigation, visible focus, screen-reader labels, reduced-motion support, textual map alternatives.

---

# 16. DESIGN QUALITY CHECKLIST

Consistent spacing, typography, responsiveness, zero horizontal overflow, accessible buttons, clear loading/empty/error states, proper map attribution, reduced-motion support.

---

# 17. FINAL DESIGN PRINCIPLE

**Design objective: Make tracking a train journey feel as effortless as checking a location on Apple Maps.**

# END OF DESIGN.MD
