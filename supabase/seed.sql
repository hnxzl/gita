-- Seed data for local development
-- Run after migrations: supabase db reset

-- ============================================
-- 1. KPI Definitions
-- ============================================
INSERT INTO public.kpi_definitions (name, description, formula, unit, target_value, period_type, is_active) VALUES
('Total GMV', 'Total Gross Merchandise Value', 'SUM(gmv)', 'IDR', 5000000000, 'monthly', true),
('Active Creators', 'Creators with at least 1 content posted', 'COUNT(DISTINCT creator_id)', 'count', 150, 'monthly', true),
('Qualified Creators', 'Creators meeting qualification criteria', 'COUNT(*) FILTER (WHERE qualified_status = ''qualified'')', 'count', 100, 'monthly', true),
('Conversion Rate', 'Content to Sale conversion', 'COUNT(orders) / COUNT(content)', '%', 2.5, 'monthly', true),
('Average Commission', 'Average commission per creator', 'AVG(commission)', 'IDR', 5000000, 'monthly', true),
('Retention Rate', 'Month-over-month creator retention', 'COUNT(retained) / COUNT(active)', '%', 80, 'monthly', true);

-- ============================================
-- 2. Product COGS Mappings
-- ============================================
INSERT INTO public.product_cogs_mappings (product_alias, normalized_alias, cogs_per_unit, unit_type, status, source) VALUES
('Bite Cheese', 'bite cheese', 13536, 'pcs', 'approved', 'manual'),
('Bite Chocolate', 'bite chocolate', 12800, 'pcs', 'approved', 'manual'),
('Bite Spicy', 'bite spicy', 14200, 'pcs', 'finance_pending', 'manual'),
('Unknown Product', 'unknown product', 0, 'pcs', 'unmapped', 'manual')
ON CONFLICT (normalized_alias) DO NOTHING;

-- ============================================
-- 3. Creators (sample data)
-- ============================================
INSERT INTO public.creators (
    legacy_affiliate_id, platform, external_creator_id, username, username_normalized,
    display_name, profile_url, whatsapp, source, tier, niche, city,
    lifecycle, collaboration_status, total_gmv, total_orders, total_content, total_commission, notes
) VALUES
('AF-001', 'tiktok', 'TT-12345', 'beautyqueen', 'beautyqueen', 'Beauty Queen', 'https://tiktok.com/@beautyqueen', '+628123456789', 'manual', 'gold', 'beauty', 'Jakarta', 'active', 'active', 250000000, 1250, 45, 37500000, 'Top performer'),
('AF-002', 'instagram', 'IG-67890', 'techguru', 'techguru', 'Tech Guru', 'https://instagram.com/techguru', '+628123456790', 'manual', 'silver', 'tech', 'Bandung', 'active', 'active', 180000000, 980, 32, 27000000, 'Consistent content'),
('AF-003', 'tiktok', 'TT-54321', 'fashionista', 'fashionista', 'Fashionista', 'https://tiktok.com/@fashionista', '+628123456791', 'manual', 'platinum', 'fashion', 'Surabaya', 'active', 'active', 420000000, 2100, 67, 63000000, 'High engagement'),
('AF-004', 'shopee', 'SP-98765', 'gamerpro', 'gamerpro', 'Gamer Pro', 'https://shopee.co.id/gamerpro', '+628123456792', 'manual', 'bronze', 'gaming', 'Medan', 'inactive', 'ended', 50000000, 320, 12, 7500000, 'Churned'),
('AF-005', 'instagram', 'IG-13579', 'lifestyle', 'lifestyle', 'Lifestyle', 'https://instagram.com/lifestyle', '+628123456793', 'manual', 'silver', 'lifestyle', 'Jakarta', 'active', 'active', 150000000, 850, 28, 22500000, 'Growing');

-- ============================================
-- 4. Campaigns
-- ============================================
INSERT INTO public.campaigns (
    name, description, start_date, end_date, platform, reward_type, reward_rule,
    reward_budget, sample_product, sample_value_per_creator, target_creators, status
) VALUES
('Summer Campaign 2026', 'Summer collection promotion', '2026-06-01', '2026-08-31', 'tiktok', 'commission', '15% commission on net GMV', 500000000, 'Summer Collection', 150000, 50, 'active'),
('Back to School', 'School essentials campaign', '2026-07-15', '2026-09-15', 'instagram', 'hybrid', 'Fixed Rp 500k + 10% commission', 300000000, 'School Essentials', 200000, 30, 'draft'),
('Holiday Special', 'Holiday bundle promotion', '2025-11-01', '2025-12-31', 'tiktok', 'fixed', 'Rp 1M per qualified post', 200000000, 'Holiday Bundle', 300000, 20, 'completed'),
('New Year 2026', 'New year promotion', '2026-01-01', '2026-01-31', 'shopee', 'sample_only', 'Sample products only', 100000000, 'New Year Kit', 100000, 15, 'cancelled');

-- ============================================
-- 5. Actions
-- ============================================
INSERT INTO public.actions (creator_id, campaign_id, stage, decision, status, due_date, completed_at, notes)
SELECT c.id, cam.id, 'content', 'proceed', 'completed', '2026-06-15'::date, '2026-06-10 00:00:00'::timestamptz, 'Content approved'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-001'
UNION ALL
SELECT c.id, cam.id, 'negotiation', 'hold', 'in_progress', '2026-07-20'::date, NULL, 'Waiting for contract'
FROM creators c
JOIN campaigns cam ON cam.name = 'Back to School'
WHERE c.legacy_affiliate_id = 'AF-002'
UNION ALL
SELECT c.id, cam.id, 'live', 'proceed', 'completed', '2026-07-01'::date, '2026-06-28 00:00:00'::timestamptz, 'Live completed'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-003';

-- ============================================
-- 6. Content Items
-- ============================================
INSERT INTO public.content_items (creator_id, campaign_id, content_type, content_url, posted_at, gmv, commission, commission_rate, qualified_status, status, notes)
SELECT c.id, cam.id, 'video', 'https://tiktok.com/@beautyqueen/video/123', '2026-06-10 14:00:00'::timestamptz, 50000000, 7500000, 15.00, 'qualified', 'posted', 'Qualified content'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-001'
UNION ALL
SELECT c.id, cam.id, 'post', 'https://tiktok.com/@beautyqueen/post/456', '2026-06-15 10:00:00'::timestamptz, 30000000, 4500000, 15.00, 'qualified', 'posted', 'Qualified content'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-001'
UNION ALL
SELECT c.id, cam.id, 'reel', 'https://tiktok.com/@fashionista/reel/789', '2026-07-01 18:00:00'::timestamptz, 80000000, 12000000, 15.00, 'pending', 'posted', 'Under review'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-003';

-- ============================================
-- 7. Sample Items
-- ============================================
INSERT INTO public.sample_items (creator_id, campaign_id, product_alias, normalized_alias, quantity, unit_value, shipping_cost, sample_status, tracking_number, shipped_at, received_at, cogs_mapping_id, cogs_unit_snapshot, sample_cogs, cogs_status)
SELECT c.id, cam.id, 'Bite Cheese', 'bite cheese', 2, 50000, 15000, 'received', 'TRK123456', '2026-06-01 10:00:00'::timestamptz, '2026-06-03 14:00:00'::timestamptz, pcm.id, 13536, 27072, 'finance_pending'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
JOIN product_cogs_mappings pcm ON pcm.normalized_alias = 'bite cheese'
WHERE c.legacy_affiliate_id = 'AF-001'
UNION ALL
SELECT c.id, cam.id, 'Bite Chocolate', 'bite chocolate', 3, 45000, 15000, 'shipped', 'TRK123457', '2026-06-05 10:00:00'::timestamptz, NULL, pcm.id, 12800, 38400, 'finance_pending'
FROM creators c
JOIN campaigns cam ON cam.name = 'Back to School'
JOIN product_cogs_mappings pcm ON pcm.normalized_alias = 'bite chocolate'
WHERE c.legacy_affiliate_id = 'AF-002'
UNION ALL
SELECT c.id, cam.id, 'Unknown Product', 'unknown product', 1, 60000, 20000, 'planned', NULL, NULL, NULL, NULL, 0, 0, 'unmapped'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-003';

-- ============================================
-- 8. Budgets
-- ============================================
INSERT INTO public.budgets (campaign_id, period_start, period_end, allocated, spent, committed, status, notes)
(SELECT id, '2026-06-01'::date, '2026-06-30'::date, 150000000, 45000000, 30000000, 'in_progress', 'June budget'
 FROM campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1)
UNION ALL
(SELECT id, '2026-07-01'::date, '2026-07-31'::date, 200000000, 0, 50000000, 'planned', 'July budget'
 FROM campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1)
UNION ALL
(SELECT id, '2026-07-15'::date, '2026-08-15'::date, 100000000, 0, 20000000, 'planned', 'Back to School budget'
 FROM campaigns WHERE name = 'Back to School' LIMIT 1);

-- ============================================
-- 9. Payments
-- ============================================
INSERT INTO public.payments (creator_id, campaign_id, reward_sow, amount_due, due_date, payment_status, submitted_at, approved_at, paid_at, finance_reference, notes)
SELECT c.id, cam.id, 'SOW-2026-001', 67500000, '2026-06-15'::date, 'paid', '2026-06-01 10:00:00'::timestamptz, '2026-06-05 14:00:00'::timestamptz, '2026-06-10 09:00:00'::timestamptz, 'FIN-2026-045', 'Paid on time'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-001'
UNION ALL
SELECT c.id, cam.id, 'SOW-2026-002', 57000000, '2026-06-20'::date, 'approved', '2026-06-05 10:00:00'::timestamptz, '2026-06-08 11:00:00'::timestamptz, NULL, 'FIN-2026-046', 'Approved, awaiting payment'
FROM creators c
JOIN campaigns cam ON cam.name = 'Back to School'
WHERE c.legacy_affiliate_id = 'AF-002'
UNION ALL
SELECT c.id, cam.id, 'SOW-2026-003', 48000000, '2026-06-25'::date, 'submitted', '2026-06-10 10:00:00'::timestamptz, NULL, NULL, NULL, 'Under finance review'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-003'
UNION ALL
SELECT c.id, cam.id, 'SOW-2026-004', 43500000, '2026-06-10'::date, 'overdue', '2026-06-01 10:00:00'::timestamptz, NULL, NULL, NULL, 'Past due date'
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-004';

-- ============================================
-- 10. Handovers
-- ============================================
INSERT INTO public.handovers (creator_id, campaign_id, handover_type, status, due_date, qualification_status, qualification_deadline, qualification_notes, performance_gmv, performance_orders, performance_views, performance_contents, sample_items_count, content_items_count, notes)
SELECT c.id, cam.id, 'sample', 'pending', '2026-11-10'::date, 'waiting_data', '2026-11-10'::date, '', NULL::numeric, NULL::int, NULL::int, NULL::int, 0, 0, ''
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-001'
UNION ALL
SELECT c.id, cam.id, 'activation', 'in_progress', '2026-10-21'::date, 'pending', '2026-10-21'::date, 'Follow-up creator masukin grup', NULL::numeric, NULL::int, NULL::int, NULL::int, 0, 0, ''
FROM creators c
JOIN campaigns cam ON cam.name = 'Back to School'
WHERE c.legacy_affiliate_id = 'AF-002'
UNION ALL
SELECT c.id, cam.id, 'first_content', 'completed', '2026-09-14'::date, 'pass', '2026-09-10'::date, 'Follow-up creator done', 500000000::numeric, 1250::int, 450000::int, 12::int, 2::int, 5::int, ''
FROM creators c
JOIN campaigns cam ON cam.name = 'Summer Campaign 2026'
WHERE c.legacy_affiliate_id = 'AF-003';
