REVOKE ALL ON public.workbook_imports, public.workbook_import_rows FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.workbook_imports TO authenticated;
GRANT SELECT, INSERT ON public.workbook_import_rows TO authenticated;
