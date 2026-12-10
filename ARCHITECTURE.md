# ARCHITECTURE — Affiliate Monitoring System
**Version:** 2.0  
**Deployment:** GitHub Pages frontend + Supabase (recommended managed backend)  
**Status:** Proposed architecture; confirm client data-source and hosting constraints before production

## 1. Architecture decision

Use a static React + TypeScript frontend deployed to GitHub Pages, with Supabase providing PostgreSQL, Auth, Row Level Security, Storage and server-side functions.

GitHub Pages cannot host a persistent database, secure server runtime or private environment secrets. Never put a database service-role key, private API token or privileged credential in frontend code.

```text
Users
  |
  v
GitHub Pages (React + TypeScript SPA)
  |  HTTPS / Supabase client (public anon key only)
  v
Supabase Auth
  |
  +--> PostgreSQL + Row Level Security
  +--> Edge Functions (imports, COGS, privileged operations)
  +--> Storage (private source workbooks/import files)
  +--> Audit / Import / Job tables
```

The browser may read/write only through authenticated, RLS-protected APIs. Sensitive operations (bulk import commit, COGS approval, recalculation, exports with restricted fields) should use Edge Functions and validate the caller's role.

## 2. Frontend
Suggested stack:
- React + TypeScript + Vite
- React Router
- TanStack Query for server state
- TanStack Table for filtering/sorting/pagination
- Zod for client-side form validation (server validates again)
- Recharts for dashboard charts
- Tailwind CSS or an agreed component system

Suggested routes:
- `/login`
- `/dashboard`
- `/creators`
- `/creators/:id`
- `/campaigns`
- `/performance`
- `/actions`
- `/content`
- `/samples`
- `/cogs`
- `/budgets`
- `/payments`
- `/kpi`
- `/imports`
- `/audit`
- `/settings`

Frontend responsibilities:
- display dashboards and tables;
- forms and validation feedback;
- import preview and error review;
- request authorized mutations;
- show data freshness, approval state and source provenance.

Frontend must not own business-critical calculations as the sole source of truth. COGS and KPI calculations run server-side or in database functions with versioned rules.

## 3. Backend and security
Recommended Supabase services:
- PostgreSQL: canonical application database.
- Auth: email/password or approved SSO.
- RLS: enforce row and column-level access boundaries.
- Edge Functions: XLSX/CSV parsing orchestration, import commit, COGS calculation, KPI refresh, privileged exports.
- Storage: private bucket for original source workbooks and import files.

Security baseline:
- Public anon key may be used by the frontend only with strict RLS.
- Service-role key is server-only and must never be committed to GitHub or embedded in Vite variables.
- Restrict allowed origins where supported; use HTTPS.
- Enforce role checks on server and database, not only UI.
- Use private storage buckets and signed URLs for authorized downloads.
- Enable MFA for Admin/Finance if client policy requires it.
- Keep secrets in Supabase function secrets / GitHub Actions secrets, not source code.
- Configure backups and point-in-time recovery according to plan and client retention needs.

## 4. Data model (logical)

### Identity and access
- `profiles(id, display_name, email, role, pic_code, is_active, created_at)`
- `role_permissions(role, resource, action)`
- `audit_logs(id, actor_id, action, entity_type, entity_id, before_data, after_data, source_run_id, created_at)`

### Creator and campaign
- `creators(id, legacy_affiliate_id, platform, external_creator_id, username, username_normalized, display_name, profile_url, whatsapp, pic_id, source, tier, niche, city, lifecycle, collaboration_status, notes, archived_at, created_at, updated_at)`
- `creator_identity_links(id, creator_id, source_system, source_identifier, confidence, reviewed_by, reviewed_at)`
- `campaigns(id, name, start_date, end_date, platform, reward_type, reward_rule, reward_budget, sample_product, sample_value_per_creator, target_creators, status, owner_id, created_at, updated_at)`
- `creator_campaigns(id, creator_id, campaign_id, participation_status, reward_allocation, joined_at, ended_at, unique(creator_id,campaign_id))`

### Operations
- `actions(id, creator_id, campaign_id, pic_id, stage, decision, bottleneck, action, expected_impact, due_at, status, completed_at, result, notes, created_at, updated_at)`
- `content_items(id, creator_id, campaign_id, pic_id, content_type, content_url, posted_at, qualified_status, status, notes, created_at, updated_at)`
- `sample_items(id, creator_id, campaign_id, pic_id, product_alias, normalized_alias, quantity, unit_value, shipping_cost, sample_status, tracking_number, shipped_at, received_at, notes, cogs_mapping_id, cogs_unit_snapshot, sample_cogs, cogs_status, created_at, updated_at)`
- `budgets(id, period, pic_id, platform, campaign_id, cost_type, planned_amount, quantity_planned, unit_value, quantity_used, actual_amount, status, evidence_url, notes)`
- `payments(id, creator_id, campaign_id, reward_sow, amount_due, due_date, payment_status, submitted_at, approved_at, paid_at, finance_reference, notes, updated_at)`

### Performance and product COGS
- `performance_import_runs(id, platform, source_filename, checksum, period_start, period_end, row_count, accepted_count, rejected_count, duplicate_count, status, imported_by, imported_at)`
- `performance_raw(id, import_run_id, period, platform, external_creator_id, username, username_normalized, gmv_gross, refund, net_gmv, orders, products_count, video_gmv, live_gmv, showcase_gmv, clicks, ctr, commission, source_row, raw_payload)`
- `performance_creator_period(id, period, platform, creator_id, net_gmv, orders, products_count, commission, source_run_id, data_status, unique(period,platform,creator_id))`
- `product_cogs_mappings(id, alias, normalized_alias, canonical_product, cogs_per_unit, source_file_id, source_tab, approval_status, effective_from, effective_to, approved_by, approved_at, version)`
- `product_sales_lines(id, period, platform, creator_id, campaign_id, product_identifier, product_alias, sold_quantity, source_run_id, source_row, mapping_id, cogs_unit_snapshot, sales_cogs, cogs_status)`
- `kpi_definitions(id, metric_code, label, unit, formula_key, target, weight, role, effective_period, is_active)`
- `kpi_results(id, metric_code, period, actual, target, gap, achievement, status, data_status, numerator, denominator, source_description, evidence, calculation_version, generated_at)`

### Import governance
- `import_runs(id, source_type, source_filename, checksum, status, started_at, completed_at, created_by, summary)`
- `import_rows(id, import_run_id, worksheet, source_row, entity_type, source_key, raw_data, normalized_data, validation_status, error_messages, committed_entity_id)`
- `source_connections(id, provider, display_name, configuration_metadata, status, created_by)` — never store plaintext passwords or tokens here.

Use UUID primary keys internally; preserve workbook IDs in dedicated legacy/external ID fields. Use numeric/decimal types for currency, not float.

## 5. Data ingestion strategy

### Phase A — controlled workbook import
1. Admin uploads XLSX to a private Storage bucket.
2. Edge Function creates `import_runs` record and checksum.
3. Parser reads only configured worksheets and known header rows.
4. Data is loaded to staging (`import_rows`) with source row provenance.
5. Validation and mapping checks run.
6. Admin reviews row counts, errors, duplicates, unmapped products and identity matches.
7. Approved rows are committed in a database transaction.
8. Import report and audit event are written.

Do not ingest every tab by default. Start with explicitly selected tabs such as `11 MASTER CREATOR`, `10 FLOW AFFILIATE`, `17 CAMPAIGN & REWARD`, `13 ACTION TRACKER`, `19 CONTENT LOG`, `20 SAMPLE ITEM LOG`, `21 BUDGET AFFILIATE`, `22 KPI PERFORMANCE`, `28 KPI Serving`, `29 COGS Map`, `32 PERFORMANCE IMPORT LOG`, `34 PERFORMANCE RAW`, `36 PAYMENT TRACKER` and `98 AUDIT LOG`, subject to source ownership and duplicate/canonical-source review.

`01 MASTER AFFILIATE` should initially be imported as a legacy source/crosswalk candidate, not automatically merged into `11 MASTER CREATOR`.

### Phase B — future worksheet connectivity
Implement provider adapters behind a common interface:
- `XlsxUploadAdapter`
- `CsvUploadAdapter`
- `GoogleSheetsAdapter` (only after client confirmation and OAuth/service-account policy)
- `DriveAdapter` / `OneDriveAdapter` (only if required and authorized)

The core domain services must not depend on a specific spreadsheet provider. Unknown worksheet location is handled as a configuration decision, not a hardcoded assumption.

### Write-back
Default MVP behavior: database-first with export. External worksheet write-back is disabled until the client confirms the target worksheet, tab ownership, write permissions, conflict policy and source-of-truth direction. Never write to formula/cache sheets by default.

## 6. Calculation services

### Sample COGS service
Input: sample item quantity + resolved product mapping.
- Match explicit normalized alias and effective date.
- Require a single mapping.
- Snapshot mapping ID, version and unit COGS on the sample record.
- Compute `quantity × cogs_per_unit`.
- Return `UNMAPPED`, `AMBIGUOUS`, `FINANCE_PENDING` or `APPROVED`.
- Do not convert missing mapping to zero.

### Product sales COGS service
Requires product-level sales line with SKU/variant and sold quantity.
- Current performance raw schema is creator-period aggregate and lacks product SKU/variant line data.
- Service remains disabled for financial totals until an approved product-level source is connected.
- Never derive product COGS from aggregate GMV, orders or generic product count.

### KPI service
- Read KPI configuration and source records.
- Apply effective-period configuration.
- Return actual, target, gap, achievement, status, numerator/denominator, source and data confidence.
- Block metrics whose source data is incomplete or unreconciled.

## 7. GitHub Pages deployment
- Build static assets with Vite.
- Set Vite `base` to the repository path if deploying to a project site (or `/` for a configured custom domain).
- Configure React Router with hash routing or a 404 fallback strategy suitable for GitHub Pages.
- GitHub Actions builds and deploys `dist/` on push to the production branch.
- Configure frontend environment variables for Supabase URL and public anon key only.
- Never include service-role key, private tokens, spreadsheet credentials or privileged API secrets in GitHub Pages artifacts.

## 8. Environments and operations
- `development`: local frontend + Supabase development project.
- `staging`: test project and anonymized/import-copy data.
- `production`: client-owned Supabase project and GitHub repository.
- Apply SQL migrations through version control.
- Keep seed/reference data separate from production migration logic.
- Set automated database backups and periodically test restore.
- Monitor Edge Function errors, import failures, database usage and auth events.

## 9. Suggested repository layout
```text
affiliate-monitoring/
├── docs/
│   ├── PRD.md
│   ├── RULES.md
│   └── ARCHITECTURE.md
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── dashboard/
│   │   ├── creators/
│   │   ├── campaigns/
│   │   ├── performance/
│   │   ├── actions/
│   │   ├── content/
│   │   ├── samples/
│   │   ├── cogs/
│   │   ├── budgets/
│   │   ├── payments/
│   │   ├── kpi/
│   │   └── imports/
│   ├── lib/
│   ├── services/
│   └── types/
├── supabase/
│   ├── migrations/
│   ├── functions/
│   └── seed/
├── tests/
└── .github/workflows/deploy.yml
```

## 10. Delivery phases

### Phase 0 — source validation
- Confirm authoritative tab for each entity.
- Review workbook formulas and source labels.
- Confirm creator identity crosswalk.
- Confirm Finance approval of COGS mappings.
- Obtain product-level sales export sample.
- Confirm worksheet provider and write-back expectations.

### Phase 1 — foundation
- Supabase project, schema, Auth, roles and RLS.
- GitHub repository and Pages deployment.
- XLSX/CSV staging import and validation.
- Audit logs and basic admin interface.

### Phase 2 — monitoring and CRUD
- Creator, campaign, action, content and sample management.
- Dashboard, filters and profile detail.
- Budget, payment and KPI views.
- Export functions.

### Phase 3 — COGS and reconciliation
- Sample COGS calculation and Finance approval workflow.
- Product sales COGS only after line-level sales data is supplied.
- KPI reconciliation and data quality dashboard.

### Phase 4 — external integrations
- Connect confirmed worksheet provider.
- Official platform APIs only after feasibility, authorization and regional access checks.
- Scheduled sync and retry/error monitoring.

## 11. Architecture risks
| Risk | Mitigation |
|---|---|
| Workbook has legacy and overlapping master tabs | Import to staging; review identity crosswalk before merge |
| Formulas/cache tabs contain computed data | Treat as read/serving outputs; do not write by default |
| Product sales COGS lacks SKU-level source | Gate feature and display missing-data status |
| COGS mappings pending Finance approval | Provisional vs approved totals separated |
| GitHub Pages is static hosting | External backend/database; no secrets in frontend |
| Unknown worksheet provider | Adapter architecture; XLSX upload is initial path |
| Duplicate performance imports | checksum, import run ID, idempotent reconciliation |
| Sensitive payment data | Finance RLS; avoid storing bank account details |

## 12. Definition of done
- A user can authenticate and only access authorized records.
- Import preview and row-level errors are available.
- Master and operational records can be managed with audit history.
- Sample COGS is reproducible from a versioned mapping.
- Sales COGS cannot be reported until product-level input exists and is approved.
- Dashboard clearly distinguishes missing, provisional, approved and reconciled data.
- Frontend deploys to GitHub Pages; database and secrets remain outside the static site.
