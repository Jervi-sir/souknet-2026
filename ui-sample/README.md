# Souknet UI Design System & TanStack + shadcn/ui Starter Kit

A portable, framework-agnostic recap of the **Souknet** editorial design system—colors, typography, custom components, and reference page layouts—ready to drop into a separate **TanStack Router / TanStack Start + shadcn/ui + Tailwind CSS v4** project.

---

## 1. Visual Identity & Tokens

- **Style**: Editorial, warm, high-legibility operational UI (`shadcn/ui` `new-york` style, `0.25rem` crisp radius, subtle 1px borders, no heavy drop shadows).
- **Fonts**: `Inter` (Latin) + `IBM Plex Sans Arabic` (Arabic RTL).
- **RTL-First Rules**: Always use logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s`, `border-e`) and `dir="ltr" tabular-nums` on phone numbers, codes, SKUs, URLs, and DZD amounts.

### Light Theme — Warm Ivory, Charcoal & Muted Forest Green

| Token                     | Hex       | Usage                                        |
| :------------------------ | :-------- | :------------------------------------------- |
| `--background`            | `#f7f7f2` | Page canvas                                  |
| `--foreground`            | `#20251f` | Primary text                                 |
| `--card`                  | `#ffffff` | Surface cards & tables                       |
| `--primary`               | `#365c48` | Primary actions, active accents              |
| `--secondary` / `--muted` | `#efeee8` | Subtle surface fills, table headers, sidebar |
| `--muted-foreground`      | `#646c62` | Secondary labels & metadata                  |
| `--accent`                | `#e2ebdf` | Active nav items, soft highlights            |
| `--border` / `--input`    | `#dedfd7` | 1px hairlines & input borders                |
| `--success`               | `#2f6b47` | Confirmed / Active / Delivered               |
| `--warning`               | `#a16207` | Pending / Busy / COD Unpaid                  |
| `--destructive`           | `#b43c32` | Cancelled / Danger Zone / Errors             |
| `--info`                  | `#2d5a7b` | Preparing / In Transit / Platforms           |

### Dark Theme — Deep Charcoal & Sage Forest Green

| Token                     | Hex       | Usage                                |
| :------------------------ | :-------- | :----------------------------------- |
| `--background`            | `#121512` | Page canvas                          |
| `--foreground`            | `#e9ede7` | Primary text                         |
| `--card`                  | `#1a1e1a` | Surface cards & tables               |
| `--primary`               | `#a4c5a7` | Primary actions, active accents      |
| `--secondary` / `--muted` | `#222822` | Subtle surface fills & table headers |
| `--muted-foreground`      | `#a0aa9e` | Secondary labels & metadata          |
| `--accent`                | `#293b2d` | Active nav items, soft highlights    |
| `--border` / `--input`    | `#303830` | 1px hairlines & input borders        |
| `--sidebar`               | `#161a16` | Sidebar background                   |
| `--success`               | `#7bbd92` | Confirmed / Active / Delivered       |
| `--warning`               | `#e0b05c` | Pending / Busy / COD Unpaid          |
| `--destructive`           | `#d96b62` | Cancelled / Danger Zone / Errors     |
| `--info`                  | `#7ab0d4` | Preparing / In Transit / Platforms   |

---

## 2. Quick Setup in a New TanStack + shadcn/ui Project

1. **Initialize shadcn/ui** (`new-york` style, Tailwind v4, Lucide icons):

    ```bash
    npx shadcn@latest init
    ```

2. **Install the exact shadcn/ui primitives used in Souknet**:

    ```bash
    npx shadcn@latest add accordion alert avatar badge breadcrumb button card checkbox collapsible dialog dropdown-menu input input-otp label navigation-menu select separator sheet sidebar skeleton sonner switch tooltip toggle toggle-group
    ```

3. **Copy `theme.css`** into your project's main CSS entry (e.g. `src/styles/app.css`) and load **Inter** + **IBM Plex Sans Arabic** via Google Fonts / Bunny Fonts / `@fontsource`.

4. **Copy `components/`** into `src/components/kit/` (all components here are decoupled from Laravel/Inertia and ready for `@tanstack/react-router`).

---

## 3. Folder Structure

- `preview.html` — Open directly in Chrome/Safari to preview colors, dark mode, RTL, badges, buttons, KPI cards, settings layout, and tables live.
- `theme.css` — Tailwind CSS v4 `@theme` + `:root` / `.dark` variables.
- `components/` — Reusable custom components:
    - `status-badge.tsx` — Semantic pill badge with dot indicator (`neutral | success | warning | destructive | info`).
    - `money-display.tsx` — Integer minor-unit currency formatter (`dir="ltr" tabular-nums`, default `DZD`).
    - `empty-state.tsx` — Centered empty state with icon box, description, and optional CTA.
    - `page-header.tsx` — Page title/description header with optional back button & right-aligned actions.
    - `settings-layout.tsx` — Reusable two-column `SettingsCard`, `SettingsHeader`, and `SettingsSection` system.
    - `floating-ecosystem-menu.tsx` — Floating bottom-end quick-switcher pill for cross-portal navigation.
    - `message-scroller.tsx` — `MessageBubble` + auto-scrolling `MessageScroller` with incoming/outgoing/system bubbles, "Latest" jump pill, and composer.
- `examples/` — Reference page templates built with these primitives:
    - `components-showcase-example.tsx` — Interactive showcase of Inputs, Select options, Checkboxes, Switch, ToggleGroup, Alerts, Accordion, and Message Scroller.
    - `dashboard-shell-example.tsx` — Analytics KPI strip + filterable data table.
    - `settings-page-example.tsx` — Two-column `SettingsCard` + `SettingsSection` + Danger Zone.
    - `order-detail-example.tsx` — 5 lifecycle badges, editable line-item table, Quick Call button, timeline & customer card.
    - `agent-workspace-example.tsx` — 4-card stats bar, left queue list, right task detail & call outcome logger.
