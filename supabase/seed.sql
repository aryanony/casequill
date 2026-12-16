-- Synthetic development & staging seed ONLY (no real users, no real patient data).
-- Draft General Medicine department and unapproved template records pending D-03 clinician review.

INSERT INTO public.departments (slug, name, status)
VALUES ('general-medicine', 'General Medicine', 'draft')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.templates (department_id, slug, name, case_type, status)
SELECT d.id, 'medicine-long-case', 'Medicine Long Case', 'long', 'draft'
FROM public.departments d
WHERE d.slug = 'general-medicine'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.templates (department_id, slug, name, case_type, status)
SELECT d.id, 'medicine-short-case', 'Medicine Short Case', 'short', 'draft'
FROM public.departments d
WHERE d.slug = 'general-medicine'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.templates (department_id, slug, name, case_type, status)
SELECT d.id, 'medicine-quick-note', '90-Second Quick Note', 'quick', 'draft'
FROM public.departments d
WHERE d.slug = 'general-medicine'
ON CONFLICT (slug) DO NOTHING;
