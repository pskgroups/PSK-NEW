/**
 * App display version — shown on the login/home page.
 *
 * Naming: CLD-<major>.<minor>
 * Increment the minor number for every new release build
 * (CLD-2.0 → CLD-2.1 → CLD-2.2 …); bump the major for big releases.
 */
/*
 * VERSION HISTORY (increment on EVERY build so testers can confirm the build):
 * CLD-2.0 — 2026-07-16: eway QR flow, held-GRN assignment, vehicle arrival report
 * CLD-2.1 — 2026-07-16: hold/resume full-snapshot fix (no data loss on hold)
 * CLD-2.2 — 2026-07-16: bug-list fixes (navigation, vehicle dedupe+remarks, Vahan
 *            status, QC per item, GST scanner merge, offline sync report, held-GRN
 *            visibility for creator, online-entry message)
 * CLD-2.3 — 2026-07-16: vehicle-GRN starts with e-way QR; PO-click crash fixed;
 *            Force Sync button removed; Held GRNs visible to site accountant
 * CLD-2.4 — 2026-07-16: e-way date&time picker fallback (+more QR date formats);
 *            Vehicles Arrived Today card (replaces Group Photo Verify); Inventory
 *            Type selection (5 types, 4 placeholders); login page shows only login
 * CLD-2.5 — 2026-07-21: Machinery Inventory (Machine In/Out) + Rental Materials
 *            (Work Order / MRP / CMR) activated; Site to Site Transfer inventory —
 *            Inter Project Request → Issues (stock out) → Receipt GRN starting from
 *            e-way bill & site transfer DC, items pulled from the issue list; new
 *            SQLite tables (IBREQ, IBISSUE, IBREC families) per web table design
 * CLD-2.6 — 2026-07-22: Site-to-Site Transfer sample data (SAMPLE SITE A/B,
 *            pending request, in-transit issue, completed receipt, opening
 *            stock) auto-seeded on opening Site Transfer so the full flow can
 *            be tested before server sync; site-list query key-case fix
 * CLD-2.7 — 2026-07-22: Inter Project Receipt starts with the e-way bill QR
 *            scanner (same as PO-based GRN) — scan fills GST no, e-way bill no
 *            and date (all editable, saved to IBRECBASIC); mismatch warning
 *            when the scanned e-way bill differs from the issue's
 */
export const APP_VERSION_NAME = 'CLD-2.7';
