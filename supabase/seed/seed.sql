-- 003_seed_data.sql
-- Seed data for development
-- Run after 001_core_tables.sql and 002_rls_policies.sql
-- Note: Auth users must be created first via Supabase Auth UI or API

-- ============================================================
-- AUTH USERS (Create these manually in Supabase Auth UI first)
-- ============================================================
-- Email: admin@miasso.com        | Password: admin123        | Role: admin
-- Email: leader@miasso.com       | Password: leader123       | Role: leader
-- Email: pic@miasso.com          | Password: pic123          | Role: pic
-- Email: finance@miasso.com      | Password: finance123      | Role: finance
-- Email: viewer@miasso.com       | Password: viewer123       | Role: viewer
--
-- After creating users in Auth UI, run the following to create profiles:
-- (Replace UUIDs with actual auth.users.id values from your Supabase project)

-- Example (replace with actual UUIDs from auth.users):
-- INSERT INTO public.profiles (id, display_name, email, role, pic_code, is_active) VALUES
-- ('REPLACE_WITH_ADMIN_UUID', 'Admin User', 'admin@miasso.com', 'admin', 'PIC-ADM', true),
-- ('REPLACE_WITH_LEADER_UUID', 'John Leader', 'leader@miasso.com', 'leader', 'PIC-LDR', true),
-- ('REPLACE_WITH_PIC_UUID', 'Jane PIC', 'pic@miasso.com', 'pic', 'PIC-JAN', true),
-- ('REPLACE_WITH_FINANCE_UUID', 'Finance Team', 'finance@miasso.com', 'finance', 'PIC-FIN', true),
-- ('REPLACE_WITH_VIEWER_UUID', 'Viewer User', 'viewer@miasso.com', 'viewer', 'PIC-VIEW', true);

-- ============================================================
-- KPI DEFINITIONS
-- ============================================================
INSERT INTO public.kpi_definitions (metric_code, label, unit, formula_key, target, weight, role, effective_period, is_active) VALUES
('GMV_TOTAL', 'Total GMV', 'IDR', 'SUM(net_gmv)', 2200000000, 30, 'leader', '2026-06', true),
('CREATORS_ACTIVE', 'Active Creators', 'Count', 'COUNT(DISTINCT creator_id) WHERE lifecycle=active', 1200, 20, 'leader', '2026-06', true),
('CONTENT_QUALIFIED_RATE', 'Content Qualified Rate', '%', 'COUNT(qualified)/COUNT(total)*100', 85, 15, 'pic', '2026-06', true),
('SAMPLE_COST_PER_CREATOR', 'Sample Cost per Creator', 'IDR', 'SUM(sample_cogs)/COUNT(DISTINCT creator_id)', 200000, 10, 'finance', '2026-06', true),
('PAYMENT_ON_TIME_RATE', 'Payment On-Time Rate', '%', 'COUNT(paid_on_time)/COUNT(total)*100', 90, 15, 'finance', '2026-06', true),
('CAMPAIGN_ROI', 'Campaign ROI', 'Ratio', 'SUM(commission)/SUM(costs)', 3.0, 10, 'leader', '2026-06', true)
ON CONFLICT (metric_code) DO NOTHING;

-- ============================================================
-- PRODUCT COGS MAPPINGS (Finance approval pending)
-- ============================================================
INSERT INTO public.product_cogs_mappings (alias, normalized_alias, canonical_product, cogs_per_unit, source_tab, approval_status, effective_from, version) VALUES
('Bite Cheese', 'bite cheese', 'Single Bite', 13536, '29 COGS Map', 'pending', '2026-01-01', 1),
('Bite Chocolate', 'bite chocolate', 'Single Bite', 12800, '29 COGS Map', 'pending', '2026-01-01', 1),
('Bite Original', 'bite original', 'Single Bite', 12000, '29 COGS Map', 'pending', '2026-01-01', 1),
('Bite Spicy', 'bite spicy', 'Single Bite', 14200, '29 COGS Map', 'pending', '2026-01-01', 1),
('Bite Cheese Large', 'bite cheese large', 'Large Bite', 22000, '29 COGS Map', 'pending', '2026-01-01', 1)
ON CONFLICT (normalized_alias, effective_from) DO NOTHING;

-- ============================================================
-- SAMPLE CREATORS (for testing)
-- ============================================================
-- Note: These need actual profile UUIDs. Replace PIC IDs with actual profile UUIDs.
-- For now, we'll insert without PIC references to avoid FK errors.

INSERT INTO public.creators (legacy_affiliate_id, platform, external_creator_id, username, username_normalized, display_name, profile_url, whatsapp, source, tier, niche, city, lifecycle, collaboration_status, notes) VALUES
('AFF-001', 'tiktok', 'TT-12345', 'beautyqueen', 'beautyqueen', 'Beauty Queen', 'https://tiktok.com/@beautyqueen', '+62 812-3456-7890', 'Direct', 'Gold', 'Beauty', 'Jakarta', 'active', 'active', 'Top performer'),
('AFF-002', 'instagram', 'IG-67890', 'techguru', 'techguru', 'Tech Guru', 'https://instagram.com/techguru', '+62 813-4567-8901', 'Referral', 'Silver', 'Technology', 'Bandung', 'active', 'active', ''),
('AFF-003', 'tiktok', 'TT-54321', 'fashionista', 'fashionista', 'Fashionista', 'https://tiktok.com/@fashionista', '+62 814-5678-9012', 'Agency', 'Gold', 'Fashion', 'Surabaya', 'active', 'active', ''),
('AFF-004', 'shopee', 'SP-98765', 'gamerpro', 'gamerpro', 'Gamer Pro', 'https://shopee.co.id/gamerpro', '+62 815-6789-0123', 'Direct', 'Bronze', 'Gaming', 'Medan', 'inactive', 'paused', 'On break'),
('AFF-005', 'instagram', 'IG-13579', 'lifestyle', 'lifestyle', 'Lifestyle', 'https://instagram.com/lifestyle', '+62 816-7890-1234', 'Referral', 'Silver', 'Lifestyle', 'Jakarta', 'onboarding', 'pending', 'New creator')
ON CONFLICT (platform, username_normalized) DO NOTHING;

-- ============================================================
-- SAMPLE CAMPAIGNS
-- ============================================================
INSERT INTO public.campaigns (name, start_date, end_date, platform, reward_type, reward_rule, reward_budget, sample_product, sample_value_per_creator, target_creators, status, owner_id) VALUES
('Summer Campaign 2026', '2026-06-01', '2026-08-31', 'tiktok', 'commission', '15% commission on net GMV', 500000000, 'Summer Collection', 150000, 50, 'active', NULL),
('Back to School', '2026-07-15', '2026-09-15', 'instagram', 'hybrid', 'Fixed Rp 500k + 10% commission', 300000000, 'School Essentials', 200000, 30, 'draft', NULL),
('Holiday Special', '2025-11-01', '2025-12-31', 'tiktok', 'fixed', 'Rp 1M per qualified post', 200000000, 'Holiday Bundle', 300000, 20, 'completed', NULL),
('New Year 2026', '2026-01-01', '2026-01-31', 'shopee', 'sample_only', 'Sample products only', 100000000, 'New Year Kit', 100000, 15, 'cancelled', NULL)
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE CREATOR-CAMPAIGN RELATIONS
-- ============================================================
-- Run after creators and campaigns exist, with actual UUIDs

-- ============================================================
-- SAMPLE ACTIONS
-- ============================================================
INSERT INTO public.actions (creator_id, campaign_id, pic_id, stage, decision, bottleneck, action, expected_impact, due_at, status, completed_at, result, notes) VALUES
((SELECT id FROM public.creators WHERE username = 'beautyqueen' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'content', 'proceed', 'Waiting for creator approval', 'Follow up on content draft', 'Launch on schedule', '2026-06-15T23:59:00Z', 'in_progress', NULL, NULL, 'Creator confirmed availability'),
((SELECT id FROM public.creators WHERE username = 'techguru' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'negotiation', 'hold', 'Rate negotiation', 'Negotiate commission rate', 'Secure creator within budget', '2026-06-10T23:59:00Z', 'overdue', NULL, NULL, 'Creator requested higher rate'),
((SELECT id FROM public.creators WHERE username = 'fashionista' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Back to School' LIMIT 1), 
 NULL, 'contract', 'proceed', NULL, 'Send contract for signature', 'Formalize partnership', '2026-06-20T23:59:00Z', 'pending', NULL, NULL, 'Contract drafted'),
((SELECT id FROM public.creators WHERE username = 'beautyqueen' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'review', 'proceed', NULL, 'Review content performance', 'Optimize future campaigns', '2026-06-25T23:59:00Z', 'completed', '2026-06-12T14:00:00Z', 'Exceeded targets by 15%', 'Great engagement')
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE CONTENT ITEMS
-- ============================================================
INSERT INTO public.content_items (creator_id, campaign_id, pic_id, content_type, content_url, posted_at, qualified_status, status, notes) VALUES
((SELECT id FROM public.creators WHERE username = 'beautyqueen' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'video', 'https://tiktok.com/@beautyqueen/video/123', '2026-06-10T14:30:00Z', 'qualified', 'posted', 'High engagement'),
((SELECT id FROM public.creators WHERE username = 'techguru' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'reel', 'https://instagram.com/reel/abc', '2026-06-11T10:00:00Z', 'qualified', 'posted', ''),
((SELECT id FROM public.creators WHERE username = 'fashionista' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Back to School' LIMIT 1), 
 NULL, 'live', 'https://tiktok.com/@fashionista/live/456', NULL, 'pending', 'scheduled', 'Scheduled for Jun 15'),
((SELECT id FROM public.creators WHERE username = 'beautyqueen' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'video', 'https://tiktok.com/@beautyqueen/video/789', '2026-06-05T18:00:00Z', 'not_qualified', 'posted', 'Below minimum views')
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE SAMPLE ITEMS (with COGS)
-- ============================================================
INSERT INTO public.sample_items (creator_id, campaign_id, pic_id, product_alias, normalized_alias, quantity, unit_value, shipping_cost, sample_status, tracking_number, shipped_at, received_at, notes, cogs_mapping_id, cogs_unit_snapshot, sample_cogs, cogs_status) VALUES
((SELECT id FROM public.creators WHERE username = 'beautyqueen' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'Bite Cheese', 'bite cheese', 2, 50000, 15000, 'received', 'TRK123456', '2026-06-01T10:00:00Z', '2026-06-03T14:00:00Z', '', 
 (SELECT id FROM public.product_cogs_mappings WHERE normalized_alias = 'bite cheese' LIMIT 1), 
 13536, 27072, 'finance_pending'),
((SELECT id FROM public.creators WHERE username = 'techguru' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'Bite Chocolate', 'bite chocolate', 3, 45000, 15000, 'shipped', 'TRK123457', '2026-06-05T10:00:00Z', NULL, '', 
 (SELECT id FROM public.product_cogs_mappings WHERE normalized_alias = 'bite chocolate' LIMIT 1), 
 12800, 38400, 'finance_pending'),
((SELECT id FROM public.creators WHERE username = 'fashionista' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Back to School' LIMIT 1), 
 NULL, 'Unknown Product', 'unknown product', 1, 60000, 20000, 'planned', NULL, NULL, NULL, '', 
 NULL, NULL, NULL, 'unmapped'),
((SELECT id FROM public.creators WHERE username = 'gamerpro' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 NULL, 'Bite Cheese', 'bite cheese', 5, 50000, 25000, 'ordered', NULL, NULL, NULL, '', 
 (SELECT id FROM public.product_cogs_mappings WHERE normalized_alias = 'bite cheese' LIMIT 1), 
 13536, 67680, 'finance_pending')
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE BUDGETS
-- ============================================================
INSERT INTO public.budgets (period, pic_id, platform, campaign_id, cost_type, planned_amount, quantity_planned, unit_value, quantity_used, actual_amount, status, evidence_url, notes) VALUES
('2026-06', NULL, 'tiktok', (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 'Sample Products', 200000000, 100, 50000, 85, 170000000, 'in_progress', '', ''),
('2026-06', NULL, 'instagram', (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 'Shipping', 50000000, 100, 15000, 80, 40000000, 'in_progress', '', ''),
('2026-06', NULL, 'tiktok', (SELECT id FROM public.campaigns WHERE name = 'Back to School' LIMIT 1), 'Rewards', 100000000, 50, 500000, 30, 60000000, 'in_progress', '', ''),
('2026-05', NULL, 'shopee', (SELECT id FROM public.campaigns WHERE name = 'Holiday Special' LIMIT 1), 'Ads Boost', 50000000, 10, 5000000, 10, 50000000, 'completed', '', '')
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE PAYMENTS
-- ============================================================
INSERT INTO public.payments (creator_id, campaign_id, reward_sow, amount_due, due_date, payment_status, submitted_at, approved_at, paid_at, finance_reference, notes) VALUES
((SELECT id FROM public.creators WHERE username = 'beautyqueen' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 'SOW-2026-001', 67500000, '2026-06-15', 'paid', '2026-06-01T10:00:00Z', '2026-06-05T14:00:00Z', '2026-06-10T09:00:00Z', 'FIN-2026-045', 'Paid on time'),
((SELECT id FROM public.creators WHERE username = 'techguru' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 'SOW-2026-002', 57000000, '2026-06-20', 'approved', '2026-06-05T10:00:00Z', '2026-06-08T11:00:00Z', NULL, 'FIN-2026-046', 'Approved, awaiting payment'),
((SELECT id FROM public.creators WHERE username = 'fashionista' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Back to School' LIMIT 1), 
 'SOW-2026-003', 48000000, '2026-06-25', 'submitted', '2026-06-10T10:00:00Z', NULL, NULL, NULL, 'Under finance review'),
((SELECT id FROM public.creators WHERE username = 'gamerpro' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 'SOW-2026-004', 43500000, '2026-06-10', 'overdue', '2026-06-01T10:00:00Z', NULL, NULL, NULL, 'Past due date'),
((SELECT id FROM public.creators WHERE username = 'lifestyle' LIMIT 1), 
 (SELECT id FROM public.campaigns WHERE name = 'Summer Campaign 2026' LIMIT 1), 
 'SOW-2026-005', 37500000, '2026-07-01', 'pending', NULL, NULL, NULL, NULL, 'Not yet submitted')
ON CONFLICT DO NOTHING;

-- ============================================================
-- LOGIN CREDENTIALS SUMMARY
-- ============================================================
/*
=============================================================================
                        LOGIN CREDENTIALS (Supabase Auth)
=============================================================================

Create these users in Supabase Authentication > Users > Add User:

1. ADMIN
   Email: admin@miasso.com
   Password: admin123
   Role: admin
   After creation: Copy user UUID → INSERT INTO profiles (id, display_name, email, role, pic_code, is_active) 
   VALUES ('<UUID>', 'Admin User', 'admin@miasso.com', 'admin', 'PIC-ADM', true);

2. LEADER
   Email: leader@miasso.com
   Password: leader123
   Role: leader
   After creation: INSERT INTO profiles (id, display_name, email, role, pic_code, is_active) 
   VALUES ('<UUID>', 'John Leader', 'leader@miasso.com', 'leader', 'PIC-LDR', true);

3. PIC (Person in Charge)
   Email: pic@miasso.com
   Password: pic123
   Role: pic
   After creation: INSERT INTO profiles (id, display_name, email, role, pic_code, is_active) 
   VALUES ('<UUID>', 'Jane PIC', 'pic@miasso.com', 'pic', 'PIC-JAN', true);

4. FINANCE
   Email: finance@miasso.com
   Password: finance123
   Role: finance
   After creation: INSERT INTO profiles (id, display_name, email, role, pic_code, is_active) 
   VALUES ('<UUID>', 'Finance Team', 'finance@miasso.com', 'finance', 'PIC-FIN', true);

5. VIEWER
   Email: viewer@miasso.com
   Password: viewer123
   Role: viewer
   After creation: INSERT INTO profiles (id, display_name, email, role, pic_code, is_active) 
   VALUES ('<UUID>', 'Viewer User', 'viewer@miasso.com', 'viewer', 'PIC-VIEW', true);

=============================================================================
                        RUN ORDER IN SUPABASE SQL EDITOR
=============================================================================

1. Run: supabase/migrations/001_core_tables.sql
2. Run: supabase/migrations/002_rls_policies.sql  
3. Create auth users in Supabase Auth UI (5 users above)
3. Run: supabase/seed/seed.sql (this file)
4. Update profiles table with actual auth user UUIDs

=============================================================================
*/