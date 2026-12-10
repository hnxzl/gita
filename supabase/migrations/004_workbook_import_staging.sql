CREATE TABLE public.workbook_imports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_name TEXT NOT NULL CHECK (length(file_name) BETWEEN 1 AND 255),
    file_sha256 TEXT NOT NULL CHECK (file_sha256 ~ '^[0-9a-f]{64}$'),
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes BETWEEN 1 AND 62914560),
    status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'staged', 'failed', 'promoted')),
    sheet_count INTEGER NOT NULL DEFAULT 0 CHECK (sheet_count >= 0),
    source_row_count INTEGER NOT NULL DEFAULT 0 CHECK (source_row_count >= 0),
    staged_row_count INTEGER NOT NULL DEFAULT 0 CHECK (staged_row_count >= 0),
    formula_cell_count INTEGER NOT NULL DEFAULT 0 CHECK (formula_cell_count >= 0),
    duplicate_candidate_count INTEGER NOT NULL DEFAULT 0 CHECK (duplicate_candidate_count >= 0),
    sheet_summary JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(sheet_summary) = 'array'),
    error_message TEXT CHECK (error_message IS NULL OR length(error_message) <= 2000),
    imported_by UUID NOT NULL REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX workbook_imports_active_checksum_idx
    ON public.workbook_imports (file_sha256)
    WHERE status IN ('processing', 'staged', 'promoted');

CREATE INDEX workbook_imports_created_at_idx
    ON public.workbook_imports (created_at DESC);

CREATE TABLE public.workbook_import_rows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    import_id UUID NOT NULL REFERENCES public.workbook_imports(id) ON DELETE CASCADE,
    sheet_name TEXT NOT NULL CHECK (length(sheet_name) BETWEEN 1 AND 128),
    source_row INTEGER NOT NULL CHECK (source_row > 0),
    row_hash TEXT NOT NULL CHECK (row_hash ~ '^[0-9a-f]{64}$'),
    row_data JSONB NOT NULL CHECK (
        jsonb_typeof(row_data) = 'object'
        AND pg_column_size(row_data) <= 1048576
    ),
    quality_flags TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (import_id, sheet_name, source_row)
);

CREATE INDEX workbook_import_rows_hash_idx
    ON public.workbook_import_rows (import_id, row_hash);

CREATE INDEX workbook_import_rows_sheet_idx
    ON public.workbook_import_rows (import_id, sheet_name, source_row);

ALTER TABLE public.workbook_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workbook_import_rows ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.workbook_imports TO authenticated;
GRANT SELECT, INSERT ON public.workbook_import_rows TO authenticated;

CREATE POLICY workbook_imports_admin_select ON public.workbook_imports
    FOR SELECT TO authenticated
    USING (public.is_active_user() AND public.is_admin());

CREATE POLICY workbook_imports_admin_insert ON public.workbook_imports
    FOR INSERT TO authenticated
    WITH CHECK (
        public.is_active_user()
        AND public.is_admin()
        AND imported_by = auth.uid()
        AND status = 'processing'
    );

CREATE POLICY workbook_imports_admin_update ON public.workbook_imports
    FOR UPDATE TO authenticated
    USING (
        public.is_active_user()
        AND public.is_admin()
        AND imported_by = auth.uid()
    )
    WITH CHECK (
        public.is_active_user()
        AND public.is_admin()
        AND imported_by = auth.uid()
    );

CREATE POLICY workbook_import_rows_admin_select ON public.workbook_import_rows
    FOR SELECT TO authenticated
    USING (public.is_active_user() AND public.is_admin());

CREATE POLICY workbook_import_rows_admin_insert ON public.workbook_import_rows
    FOR INSERT TO authenticated
    WITH CHECK (
        public.is_active_user()
        AND public.is_admin()
        AND EXISTS (
            SELECT 1
            FROM public.workbook_imports
            WHERE id = import_id
              AND imported_by = auth.uid()
              AND status = 'processing'
        )
    );

CREATE TRIGGER update_workbook_imports_updated_at
    BEFORE UPDATE ON public.workbook_imports
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
