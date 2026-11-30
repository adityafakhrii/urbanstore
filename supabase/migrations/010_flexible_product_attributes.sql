-- ============================================================================
-- 010: Allow custom product categories, subcategories, fabrics, fit scales,
-- and bestseller tabs created dynamically from the Admin Product Form.
-- ============================================================================

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_subcategory_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_bestseller_tab_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_fabric_type_check;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_fit_scale_check;
