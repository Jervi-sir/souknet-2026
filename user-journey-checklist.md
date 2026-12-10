# Souknet — End-to-End User Journey & QA Walkthrough Checklist

> **Reset & Seed Demo Data Anytime**:
>
> ```bash
> php artisan migrate:fresh --seed --seeder=SouknetDemoSeeder
> ```
>
> **Demo Credentials** (password for all accounts: `password`):
>
> - **Merchant Owner**: `merchant@souknet.dz`
> - **Shared Confirmation & Follow-Up Agent**: `agent@souknet.dz`
> - **Platform Admin**: `admin@souknet.dz`

---

## 1. Public Customer Journey (Guest — No Login Required)

- [x] **1.1 Editorial Homepage** (`/`)
    - [x] Live ecosystem stats display `58` wilayas, `2` published businesses, and `6` marketplace products.
    - [ ] Clicking a featured product navigates to `/marketplace/{ulid}`.
    - [ ] Clicking a featured business navigates to `/directory/{slug}`.
- [ ] **1.2 Business Directory** (`/directory`)
    - [ ] Search/filter by wilaya and category returns matching businesses.
    - [ ] Opening `/directory/atlas-leather-algiers` displays the **Verified** badge, Algiers location, tagline, and contact details.
- [ ] **1.3 Storefront COD Checkout** (`/s/atlas-leather`)
    - [ ] Open **Artisanal Leather Wallet**, choose quantity `1`, enter customer name, Algerian phone (e.g. `0550123456`), and wilaya, and submit.
    - [ ] Redirects to `/s/atlas-leather/orders/{ulid}` with the generated order reference and `DZD` total.
- [ ] **1.4 Public Marketplace COD Checkout** (`/marketplace`)
    - [ ] Search for `Watch` and test sorting (`price_asc` / `price_desc`).
    - [ ] Open **Smart Watch Pro DZ**, submit a COD order, and verify redirect to `/orders/track/{ulid}`.
    - [ ] Verify the **Continue Shopping on Marketplace** link navigates back to `/marketplace`.
- [ ] **1.5 Campaign Landing Page & Promo + UTM** (`/lp/eid-leather-wallet?utm_source=tiktok&utm_medium=cpc&utm_campaign=eid2026`)
    - [ ] Promo price (`2,200 DZD`) is displayed alongside regular price (`2,800 DZD`).
    - [ ] Submitting the COD form redirects to `/orders/track/{ulid}` with the discounted total calculated server-side.

---

## 2. Merchant Owner Journey (`merchant@souknet.dz` → `/login`)

- [ ] **2.1 Live Analytics Dashboard** (`/dashboard`)
    - [ ] KPIs reflect newly placed orders (Total Orders, Confirmation Rate, Delivery Rate, Gross COD Volume).
    - [ ] Channel Breakdown (`storefront`, `marketplace`, `landing_page`), Top Wilayas, and Recent Orders match real database records.
- [ ] **2.2 Operational Notification Bell** (Top Header)
    - [ ] Bell icon shows unread count badge for new COD orders.
    - [ ] Clicking an alert navigates to the target order and marks it read.
    - [ ] Clicking **Mark all read** clears the unread badge.
- [ ] **2.3 Orders & Timeline** (`/dashboard/orders`)
    - [ ] Open the Landing Page order placed in `1.5`.
    - [ ] Verify `discount_minor`, `total_minor`, and `OrderTimeline` events are accurate.
- [ ] **2.4 Products & Inventory** (`/dashboard/products`, `/dashboard/inventory`)
    - [ ] Confirm `reserved_qty` incremented and `available_qty = physical_qty - reserved_qty`.
    - [ ] Toggle **Publish / Published** on a product for Marketplace and verify `/marketplace` reflects the change.
    - [ ] Perform a stock adjustment in `/dashboard/inventory` and verify the inventory ledger updates.
- [ ] **2.5 Campaign Landing Pages** (`/dashboard/landing-pages`)
    - [ ] Create a new campaign landing page with a promo price.
    - [ ] Click **Open** to verify `/lp/{slug}` renders publicly.
    - [ ] Toggle status to **Draft** and verify `/lp/{slug}` returns `404`.
- [ ] **2.6 Multi-Organization Switching** (Sidebar Switcher)
    - [ ] Switch from **Atlas Leather Algiers** to **Oran Tech Store**.
    - [ ] Confirm Dashboard KPIs, Products, Stores, Orders, and Finance switch strictly to Oran Tech's tenant scope.
- [ ] **2.7 Confirmation & Store-Scoped Agents** (`/dashboard/confirmation`)
    - [ ] Switch confirmation mode (`Merchant` vs `Souknet Shared`) and inspect the queue.
    - [ ] Enroll a member in `/dashboard/organization/members` and optionally restrict them to specific stores (`scoped_store_ids`).
- [ ] **2.8 Delivery, Finance & Billing**
    - [ ] `/dashboard/delivery`: Inspect carrier account configuration (Yalidine / ZR Express) and shipment dispatch.
    - [ ] `/dashboard/finance`: Inspect COD ledger entries (`cod_held` / `cod_remitted`) and carrier remittance reconciliation.
    - [ ] `/dashboard/billing`: Verify active plan (**Growth** on Atlas Leather, **Starter** on Oran Tech) and invoice history.

---

## 3. Shared Confirmation & Follow-Up Agent Journey (`agent@souknet.dz` → `/login`)

- [ ] **3.1 Confirmation Workspace** (`/agent/confirmation`)
    - [ ] Assigned confirmation tasks from _Atlas Leather Algiers_ appear in the queue.
    - [ ] Toggle agent availability (`Available` / `Offline`) and verify status updates.
    - [ ] Select a task, click **Start Call**, record an attempt outcome (`Confirmed`, `No Answer`, `Callback Scheduled`, or `Cancelled`), and add notes.
    - [ ] Verify the order's `confirmation_status` and `OrderTimeline` reflect the recorded attempt.
- [ ] **3.2 Follow-Up Workspace** (`/agent/followup`)
    - [ ] Confirm the 3-pane workspace loads cleanly and lists any open delivery exception cases assigned to the agent.

---

## 4. Platform Admin Journey (`admin@souknet.dz` → `/login`)

- [ ] **4.1 Platform Overview & Org Moderation** (`/admin`)
    - [ ] Review global platform counts and organization statuses.
    - [ ] Suspend **Oran Tech Store** and verify `/s/oran-tech`, `/directory/oran-tech-store`, and its marketplace products return `404`.
    - [ ] Re-activate **Oran Tech Store** and verify public pages return `200`.
- [ ] **4.2 Business Directory Moderation** (`/admin/businesses`)
    - [ ] Update verification status on a business profile and verify the badge updates on `/directory`.
- [ ] **4.3 Shared Agent Pool** (`/admin/shared-agents`)
    - [ ] Inspect `Meriem Khelifi (agent@souknet.dz)` and trigger **Dispatch Shared Queues**.
- [ ] **4.4 Immutable Audit Logs** (`/admin/audit-logs`)
    - [ ] Confirm sensitive actions (organization suspension, verification changes, billing, reconciliation) are logged with actor and metadata.

---

## 5. Cross-Cutting UI, RTL & Security Checks

- [ ] **5.1 Arabic RTL (`AR`)**: Switch locale to `AR`; confirm `dir="rtl"` flips layout cleanly while phone numbers, SKUs, and references stay readable (`dir="ltr"`).
- [ ] **5.2 Light / Dark Theme**: Toggle Light and Dark modes; verify contrast on cards, tables, badges, and notification dropdowns.
- [ ] **5.3 Mobile Responsive (`390px`)**: Check `/`, `/marketplace`, `/lp/eid-leather-wallet`, and `/dashboard` at `390px` width for zero unintended horizontal overflow.
- [ ] **5.4 Automated CI Gate**:
    - [ ] `npm run check` (passes with 0 warnings)
    - [ ] `npm run types:check` (passes with 0 errors)
    - [ ] `vendor/bin/pint --test` (passes)
    - [ ] `vendor/bin/phpstan analyse --memory-limit=512M` (passes with 0 errors)
    - [ ] `php artisan test --compact` (all 80 tests pass)
