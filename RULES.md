# RULES — Business Logic & Data Governance
**Version:** 2.0  
**Applies to:** Affiliate Monitoring System and workbook import pipeline

## 1. Source-of-truth rules
1. The supplied workbook is an initial data source, not automatically a live database connection.
2. Every imported record must retain source workbook name, worksheet, source row, import run ID and import timestamp where applicable.
3. Do not treat all worksheets as operational source tables. Respect worksheet notes and the AUTO / INPUT / SYSTEM / LEGACY labels.
4. Formula/cache tabs are read/serving outputs unless explicitly approved as editable sources.
5. Do not overwrite historical records during import. Use upsert only with a documented stable key and retain import history.
6. Do not merge `01 MASTER AFFILIATE` and `11 MASTER CREATOR` by username alone. Establish a reviewed crosswalk using platform, normalized username, profile URL/external ID and other evidence.
7. Preserve existing Creator ID, Affiliate ID, Campaign ID, Content ID, Sample Item ID and Payment ID values.

## 2. Identity and duplicate rules
- Normalize platform to a controlled enum (e.g. TikTok, Shopee, Instagram, Other).
- Normalize username by trimming whitespace and applying case normalization; preserve original display value.
- Primary duplicate candidate: platform + normalized username.
- Stronger match: platform + external creator ID, or exact profile URL where available.
- Phone/WhatsApp is a secondary match signal, not a standalone automatic merge key.
- A possible duplicate must be reviewed; do not silently merge two creator identities.
- A creator can participate in multiple campaigns. Use a creator-campaign junction entity rather than duplicating creator master rows.
- Affiliate ID and Creator ID remain distinct until a verified mapping is approved.

## 3. CRUD and deletion
- All user mutations must be authorized server-side.
- Use soft deletion / archival for business records. Hard delete is restricted to controlled administrative maintenance.
- Deleting a master creator must not cascade-delete performance, campaign history, content, sample or payment history.
- Prefer status changes such as Archived, Cancelled or Inactive over deletion.
- Every mutation stores actor, timestamp, entity and changed fields.

## 4. Campaign and operational status
- Campaign has a stable Campaign ID, name, date range, platform, reward configuration, owner and status.
- Validate end date is not earlier than start date.
- Creator-campaign participation is unique per creator + campaign unless client confirms multiple participation instances are valid.
- Content is one record per content URL/deliverable, not merely a count on creator profile.
- Action records preserve deadline, owner, status, completion date and outcome.
- A completed/cancelled action remains in history; create a new action instead of rewriting history.

## 5. Sample COGS rules
Source tab: `29 COGS Map`; sample transaction grain: `20 SAMPLE ITEM LOG`.

For every sample item:
1. Normalize product alias using a deterministic normalizer (trim, lowercase, collapse repeated spaces; do not fuzzy-auto-approve).
2. Resolve exact normalized alias to one canonical product.
3. Require exactly one active mapping for the effective date.
4. Calculate `sample_cogs = qty × canonical_cogs`.
5. Require `qty` to be a non-negative number; normally quantity must be greater than zero for a dispatched sample.
6. Store the mapping ID/version used at calculation time so historical cost can be reproduced.
7. If no mapping, multiple mappings, missing COGS or ambiguous alias: status = `UNMAPPED` / `AMBIGUOUS`; amount is NULL, not zero.
8. If mapping status is Finance approval pending: show provisional calculation separately and exclude it from Finance-approved totals until approved.
9. Recalculate future transactions when mapping changes only under an explicit recalculation policy. Do not silently rewrite historical approved periods.
10. Keep shipping, reward allocation and sample commercial value separate from canonical product COGS.

### Formula
`sample_cogs = quantity × canonical_cogs_per_unit`

Example based on current workbook mapping:
- `Bite Cheese` → `Single Bite` → Rp13,536/unit (currently marked Finance approval pending).
- Qty 2 would yield provisional sample COGS Rp27,072, but must remain Finance-pending until approval.

## 6. Product sales COGS rules
1. Required grain: one row per period + platform + creator + campaign (if available) + SKU/variant.
2. Required fields: product identifier or explicit alias, sold quantity, period, platform and source evidence.
3. Formula: `sales_cogs = sold_quantity × canonical_cogs_per_unit`.
4. Aggregate GMV, order count or generic product count cannot be used as sold quantity per SKU.
5. The current `34 PERFORMANCE RAW` schema has aggregate `Products` and GMV fields but no SKU/variant per sold line. It is insufficient for product-level sales COGS.
6. Until a qualifying product-level source is provided, sales COGS status must be `NOT_CALCULABLE_PRODUCT_DETAIL_MISSING`; do not show Rp0.
7. Product mapping must have an effective date and Finance approval state.
8. Refund/cancel treatment must be defined by Finance before net sales COGS is reported. Do not infer returns treatment from GMV alone.

## 7. Cost and budget classification
Keep these cost classes separate:
- Sample product COGS
- Sample shipping
- Reward / incentive
- Commission
- Ads / boost spend
- Other campaign cost

Do not combine them into one “COGS” field. Provide separate subtotals and a clearly defined total attributable affiliate cost.

## 8. Performance import rules
- Every import gets a unique Import Run ID.
- Store original filename, checksum, platform, covered period, source row count, accepted count, rejected count, duplicate count, import actor and timestamp.
- Stage rows before commit.
- Preserve raw source values and normalized values.
- Deduplication key must be defined per source; candidate key includes platform + period + external creator ID + import grain. Do not dedupe only on username when external ID exists.
- Re-importing the same file/checksum must warn and require explicit reprocess/replace behavior.
- Do not add together duplicate import runs. Use idempotent upsert/reconciliation.
- Keep raw imported records immutable; corrections create a new run or versioned correction record.

## 9. KPI and data confidence
- Every KPI must have period, metric definition, target, actual, numerator/denominator where relevant, source, evidence and status.
- KPI weights and target values are configuration data, not hardcoded UI constants.
- Missing source data is `MISSING` / `DATA_GATE`, not numeric zero.
- Distinguish actual, estimated, provisional, pending approval and reconciled values.
- KPI score must not be calculated when required inputs are missing or blocked by a data gate.
- Retain the source tab and calculation version for every served KPI value.

## 10. Payment and sensitive data
- Payment records include amount, due date, status, finance reference and notes.
- Do not store bank account credentials or unnecessary bank account details in the app. The workbook explicitly notes that bank account data is not stored in this workflow.
- Finance-only fields are protected by backend authorization.
- Payment status transitions must be auditable.

## 11. Audit rules
Record at minimum:
- actor/user ID;
- action (CREATE, UPDATE, ARCHIVE, APPROVE, IMPORT, EXPORT, RECONCILE);
- entity type and ID;
- timestamp;
- changed field list;
- before/after snapshot or diff where feasible;
- source/import run when applicable.

Audit history is append-only for normal application users.

## 12. Data validation rules
- Dates must parse unambiguously and be stored in UTC with source timezone retained where needed; display in Asia/Jakarta.
- Currency values use integer minor units or fixed decimal; never floating-point arithmetic for money.
- Quantities must be numeric and non-negative.
- IDs must be unique and immutable.
- URL fields must be valid HTTP(S) URLs when populated.
- Unknown enum values are held for review rather than silently coerced.
- Import errors must identify worksheet, row, field and reason.
