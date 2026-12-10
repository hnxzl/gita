# Affiliate Monitoring System

A modern, clean web application for monitoring and managing affiliate/creator operations based on the MIASSO 2026 workbook.

> **Readiness warning:** workbook imports can copy `.xlsx` data into restricted staging only.
> Staged data does not feed reports, dashboards, or operational tables. Most other screens still
> display demonstration data and must not be used for business decisions. KOL sections with
> incomplete data flows are disabled.

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS (custom design system)
- **State Management**: TanStack Query (React Query)
- **Tables**: TanStack Table v8
- **Charts**: Recharts
- **Forms**: Zod validation
- **Backend**: Supabase (PostgreSQL + Auth + RLS + Edge Functions)
- **Deployment**: GitHub Pages (frontend) + Supabase (backend)

## Features

- 📊 **Dashboard** - KPIs, GMV trends, platform distribution, top creators
- 👥 **Creators** - Master creator management with duplicate detection
- 🎯 **Campaigns** - Campaign CRUD with reward configuration
- 📈 **Performance** - Platform performance imports and analytics
- ✅ **Actions** - Action tracker with stages, bottlenecks, deadlines
- 📝 **Content** - Content log with qualification status
- 📦 **Samples** - Sample item tracking with COGS calculation
- 💰 **Budgets** - Budget planning vs realization
- 💳 **Payments** - Payment tracker with finance workflow
- 📊 **KPIs** - Configurable KPI definitions and results
- 📥 **Imports** - Admin-only `.xlsx` staging with workbook validation and duplicate flags
- ⚙️ **Settings** - Users, notifications, security, integrations

## Getting Started

### Prerequisites

- Node.js 20+
- npm or pnpm
- Supabase account

### Installation

```bash
# Clone and install
git clone <repository-url>
cd affiliate-monitoring
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your Supabase credentials
```

### Environment Variables

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Development

```bash
npx supabase start
npx supabase migration up
npm run dev
```

Open http://localhost:3000

### Build

```bash
npm run build
```

Output in `dist/`

## Database Setup

Run migrations in order:

```bash
# Using Supabase CLI
supabase db reset
# Or apply migrations manually in Supabase SQL editor
```

Migration files in `supabase/migrations/`:

1. `001_core_tables.sql` - Core tables and indexes
2. `002_rls_policies.sql` - Row Level Security policies
3. `003_auth_profile_hardening.sql` - Disabled-by-default profiles, safe role grants, and active-user policies
4. `004_workbook_import_staging.sql` - Restricted workbook batches and staged rows
5. `005_workbook_staging_privileges.sql` - Explicit table privilege hardening

New Auth users receive an inactive `viewer` profile. A trusted project administrator must provision
and activate each profile outside the browser client. Do not expose a Supabase service-role key to
the frontend. Disable public sign-up in hosted Supabase Auth as well as local configuration.

### Workbook staging

The Imports page accepts `.xlsx` files up to 60 MB and stages every detected sheet, including hidden
sheets. Only active administrators can access the page; database row-level security independently
enforces the same restriction. The importer hashes the workbook to prevent accidental repeat staging,
retains duplicate rows with review flags, and records parse diagnostics. It does not promote data to
operational tables or update dashboards. Failed batches may contain partial staging rows and must be
reviewed before retrying.

## Project Structure

```
affiliate-monitoring/
├── public/
├── src/
│   ├── app/              # App entry, routing
│   ├── components/
│   │   ├── ui/           # Reusable UI components
│   │   └── layout/       # Sidebar, Header, Layout
│   ├── features/         # Feature modules
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── creators/
│   │   ├── campaigns/
│   │   ├── performance/
│   │   ├── actions/
│   │   ├── content/
│   │   ├── samples/
│   │   ├── budgets/
│   │   ├── payments/
│   │   ├── kpi/
│   │   ├── imports/
│   │   └── settings/
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Utilities, Supabase client, Query client
│   ├── services/         # API services
│   ├── styles/           # Global styles
│   └── types/            # TypeScript types
├── supabase/
│   ├── migrations/       # SQL migrations
│   ├── functions/        # Edge Functions
│   └── seed/             # Seed data
└── .github/workflows/    # CI/CD
```

## Design Principles

- **Clean & Minimal** - No AI slop UI, professional SVG icons
- **Type-Safe** - Full TypeScript with strict mode
- **Accessible** - ARIA labels, keyboard navigation, focus management
- **Responsive** - Mobile-first, works on all screen sizes
- **Performant** - TanStack Query caching, virtualized tables
- **Secure** - RLS on backend, no secrets in frontend

## Deployment

### GitHub Pages (Frontend)

1. Enable GitHub Pages in repository settings
2. Set source to "GitHub Actions"
3. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Actions secrets
4. Configure authentication and migrations on the hosted Supabase project
5. Push to main branch; the workflow sets the project-site base path and SPA fallback

### Supabase (Backend)

1. Create a hosted Supabase project; GitHub Pages only hosts the static frontend
2. Apply all migrations, including profile hardening
3. Disable public sign-up and activate each profile out-of-band
4. Keep service-role credentials off the frontend

## Business Rules (from RULES.md)

- Sample COGS: `quantity × canonical_cogs_per_unit`
- Product sales COGS: Gated until SKU-level data available
- Never show 0 for unmapped COGS - show "Not Calculable"
- Duplicate detection: platform + normalized username
- Soft deletes only, audit trail for all mutations
- Currency: integer minor units or fixed decimal

## License

Private - MIASSO 2026