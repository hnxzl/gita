# PRD — Affiliate Monitoring System
**Version:** 2.0  
**Status:** Technical baseline for implementation  
**Source workbook:** `Copy of Data AFFILIATE MIASSO 2026.xlsx` (52 worksheets)  
**Hosting target:** GitHub Pages (frontend) + managed backend/database

## 1. Product direction

Build a web-based Affiliate Monitoring System for monitoring and managing the affiliate operation represented by the existing MIASSO workbook. This is not a sample-management-only application and not a replacement for every operational process in the source workbook.

The application provides:
- a unified interface for monitoring affiliate/creator, campaign, performance, action, budget, KPI, sample-cost and payment records;
- controlled CRUD for approved operational entities;
- COGS calculations for sample items and (only when product-level sales data exists) sold products;
- import, validation, reconciliation and export workflows;
- traceability from source data through calculated metrics.

**Important:** GitHub Pages hosts static frontend assets only. Persistent data, authentication, authorization, calculations and imports run through a separate backend.

## 2. Source workbook findings

The supplied workbook contains **52 worksheets**. The following tabs are particularly relevant:

| Worksheet | Role in the application |
|---|---|
| `01 MASTER AFFILIATE` | Legacy/master affiliate list: Affiliate ID, platform, username, name, account link, WhatsApp, PIC, tier, niche, city, 30-day metrics, collaboration status, notes |
| `10 FLOW AFFILIATE` | Operational affiliate flow; creator identity, PIC, recruitment source, hire/activation status, content deadlines, action, campaign, reward, sample and handover fields |
| `11 MASTER CREATOR` | Current creator master; Creator ID, platform, username, PIC, source, join date, category, lifecycle, activity, GMV, orders, handover and compliance fields |
| `12 PERFORMANCE` | Monthly/period performance serving layer |
| `13 ACTION TRACKER` | Action, bottleneck, deadline, status, outcome and notes |
| `14 KPI DASHBOARD` | KPI summary and targets |
| `16 SAMPLE & COST` | Monitoring view for sample/shipping/reward costs |
| `17 CAMPAIGN & REWARD` | Campaign setup, period, platform, reward, budget, sample, target creator and owner |
| `18 APPROACH LOG` | Acquisition/approach history |
| `19 CONTENT LOG` | One record per content link |
| `20 SAMPLE ITEM LOG` | One record per creator + campaign + product variant; quantity and unit value |
| `21 BUDGET AFFILIATE` | Budget planning and realization |
| `22 KPI PERFORMANCE` | KPI definitions, weights, target, actual and score |
| `28 KPI Serving` | Serving/cache layer for KPI values, status, source, evidence and confidence |
| `29 COGS Map` | Explicit product aliases mapped to canonical product and canonical COGS |
| `30 Data QA` | Acceptance/data-quality checks |
| `32 PERFORMANCE IMPORT LOG` | Import run and reconciliation metadata |
| `34 PERFORMANCE RAW` | Normalized raw platform performance imports |
| `36 PAYMENT TRACKER` | Payment status and finance references |
| `98 AUDIT LOG` | Historical user actions and changes |

### 2.1 Data caveats found in the workbook

1. `29 COGS Map` contains explicit aliases and canonical COGS values. Its rows are marked **“Canonical COGS; Finance approval pending”**. These values must not be treated as Finance-approved until the client confirms approval.
2. `29 COGS Map` explicitly says unknown or ambiguous product names remain unmapped and must never become Rp0.
3. `20 SAMPLE ITEM LOG` has one record per Creator + Campaign + Variant, with `Qty`, `Nilai per Unit`, `Total Nilai`, `Canonical COGS`, and `Sample COGS`. This supports sample-item COGS calculation.
4. `34 PERFORMANCE RAW` is aggregated at creator-platform-period-import-run grain. Its listed fields include GMV, refund, net GMV, orders, products, video/live/showcase, clicks, CTR and commission. The inspected schema does **not** contain a sold-product SKU/variant and sold quantity per SKU.
5. Therefore, product-sales COGS cannot safely be calculated from `34 PERFORMANCE RAW` alone. It requires an additional product-level sales export/source with product identifier and quantity. Until then the application must show **Not calculable / Product-level data missing**, not zero.
6. Workbook notes mark several tabs as AUTO, INPUT, INPUT DASHBOARD, SYSTEM or legacy. The application must respect source ownership and must not write into formula/cache tabs indiscriminately.
7. The workbook includes legacy tabs and historic monthly sheets. Import must be configured per tab; do not ingest all 52 tabs as equivalent live tables.

## 3. Goals and non-goals

### Goals
- Establish a reliable normalized database from the existing workbook.
- Provide multi-user access with role-based permissions.
- Support full CRUD for explicitly editable entities.
- Preserve source IDs where possible and create stable IDs for new records.
- Provide dashboards, filters, search, detail views and exports.
- Calculate sample COGS with traceable mappings.
- Prepare a separate product-level sales COGS capability that remains gated until adequate data is supplied.
- Keep import runs, validation errors and audit history.

### Non-goals for initial release
- Scraping TikTok/Shopee or storing Seller Center passwords.
- Assuming official platform API access is available.
- Replacing the client's financial approval process.
- Treating every workbook formula/cache tab as an editable table.
- Claiming product-level sales COGS from aggregate creator GMV or product counts.
- Rebuilding sample fulfilment as the central product purpose.

## 4. User roles and permissions

Initial roles (permission matrix is configurable):

| Role | Read | Create/update | Approve/configure | Delete |
|---|---|---|---|---|
| Admin | All data | All operational data | Roles, mappings, imports, settings | Soft-delete only; privileged |
| Leader | All operational dashboards and records | Campaign, assignment, selected master/action fields | Campaign approval, KPI targets, COGS approval if authorized | No hard delete |
| Executive / PIC | Assigned or permitted records | Creator, action, content, sample, campaign participation fields | No Finance approval | No hard delete |
| Finance | Costs, budgets, payment, COGS and reports | Finance-owned values and payment updates | COGS map approval, cost/payment approval | No hard delete |
| Viewer | Authorized read-only views | None | None | None |

RLS must enforce permissions on the backend. Hiding buttons in the frontend is not security.

## 5. Product modules

### 5.1 Overview dashboard
- GMV/net GMV, orders, creator count, active creator, content posted, campaign status, budget realization, sample cost and KPI status.
- Date range, platform, campaign, PIC, creator and data-source filters.
- Show data freshness, import status and data confidence.
- Distinguish actual, estimated, incomplete and unapproved values.

### 5.2 Creator / affiliate management
- Search and filter creator master.
- View creator profile, platform identity, PIC, source, lifecycle, campaign participation, performance history, content and activity.
- Create and update creator records with duplicate detection by platform + normalized username, and external ID/profile URL when available.
- Keep affiliate legacy IDs and current Creator IDs as separate identifiers until a verified crosswalk is established.

### 5.3 Campaign and reward
- CRUD campaign metadata and owner.
- Link multiple creators to one campaign and one creator to multiple campaigns.
- Track reward configuration and campaign dates.
- Preserve the campaign ID as the relationship key.

### 5.4 Performance
- Import platform performance files into staging.
- Preview, validate, map creators, detect duplicates and reconcile totals before commit.
- Preserve import run ID and source row.
- Display performance by period, platform, creator and campaign only where a valid mapping exists.
- Export normalized data and reports.

### 5.5 Action and content monitoring
- Manage action tracker: action, expected impact, owner/PIC, deadline, status, result and notes.
- Manage content records individually: content type, URL, post date, qualification and status.
- Show overdue and upcoming work.

### 5.6 Sample and sample-cost monitoring
- CRUD sample item records with creator, campaign, variant, quantity, status, tracking and notes.
- Resolve canonical product and COGS from `29 COGS Map`.
- Calculate sample COGS using the rule in `RULES.md`.
- Track shipping and reward allocation separately from product COGS.
- Keep missing or pending mappings visible as exceptions.

### 5.7 Product sales COGS (gated)
- Intended inputs: product-level sold SKU/variant, sold quantity, period, platform and source reference.
- Not enabled for financial reporting until a product-level source is provided and Finance approves the mapping.
- Aggregate creator performance is not a substitute for SKU-level sales quantity.

### 5.8 Budget and payment
- Budget planned vs realized by period, PIC, platform, campaign and cost type.
- Payment tracker with due date, amount, status, Finance reference and notes.
- Bank account details are not required in the application; follow the workbook's privacy note.

### 5.9 KPI and data quality
- Display KPI target, actual, gap, achievement, weight, score, status, source and evidence.
- KPI formula/weights must be configurable, not hardcoded in UI.
- Surface Data QA results and source freshness.

### 5.10 Audit and administration
- Audit create/update/approve/import/export actions.
- Record actor, timestamp, entity, entity ID, changed fields and before/after values where feasible.
- Provide import history, failed rows, mapping issues and system settings.

## 6. Data import and worksheet integration

Worksheet location is currently unknown. Build a **Source Adapter** abstraction:
- XLSX upload adapter (required for MVP).
- Google Sheets adapter (optional, only after client confirms ownership/access).
- Drive/OneDrive adapter (optional, only after client confirms platform and permissions).
- CSV import adapter for performance exports.

The first controlled import should use the supplied workbook as a snapshot. The system must not assume it is a live connected workbook.

Import workflow:
1. Upload file.
2. Select source tabs and identify header row.
3. Preview row counts and sample records.
4. Validate required fields, dates, numbers, IDs and duplicate keys.
5. Resolve identity and product mappings.
6. Show rejected rows and warnings.
7. Commit valid rows transactionally.
8. Store import run, file checksum, source sheet/row and result summary.
9. Allow export back to XLSX/CSV. Write-back to an external worksheet is a separate feature requiring explicit target confirmation.

## 7. COGS requirements

### Sample COGS
For each sample item:
`sample_cogs = quantity × canonical_cogs_per_unit`

Keep separate:
- `unit_value` / commercial sample value, if supplied;
- `canonical_cogs_per_unit`;
- `sample_cogs`;
- shipping cost;
- reward/incentive allocation;
- total attributable cost.

Do not silently substitute one cost field for another.

### Product sales COGS
For each sold SKU line:
`sales_cogs = sold_quantity × canonical_cogs_per_unit`

This requires product-level sold quantity and product mapping. If source only has aggregate creator GMV/orders/products count, the result is **not calculable**. Never estimate COGS by dividing GMV or multiplying a product count by an arbitrary value.

## 8. MVP acceptance criteria

1. User can sign in and permissions are enforced by backend RLS.
2. Admin can import the provided XLSX and see a row-level import report.
3. Import does not blindly ingest cache, formula or legacy tabs.
4. Creator, campaign, action, content, sample, budget and payment records can be managed according to role permissions.
5. Duplicate creator detection prevents accidental duplicate master records.
6. Sample COGS calculates only for uniquely mapped products and shows mapping/approval state.
7. Product sales COGS remains blocked until product-level sales records are available.
8. KPI values display source, period, status and freshness.
9. Exports are available for approved datasets.
10. All important mutations produce audit records.
11. Frontend deploys to GitHub Pages without exposing service-role keys or other secrets.
12. Data persists independently of the GitHub Pages deployment.

## 9. Open decisions before production
- Where the client currently stores/edits the workbook (Google Sheets, Excel, Drive, OneDrive or other).
- Whether dashboard changes must write back to the same worksheet or whether database-first with export is acceptable.
- Which tabs are authoritative for each entity and whether legacy `01 MASTER AFFILIATE` should be merged into `11 MASTER CREATOR`.
- Whether COGS values in `29 COGS Map` have Finance approval.
- Which product-level sales export contains SKU/variant and sold quantity.
- Final role names, user list and PIC assignment rules.
- Hosting region, retention and backup requirements.
