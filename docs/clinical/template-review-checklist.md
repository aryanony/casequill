# Clinical Template Review Checklist (13-Point Definition of Ready)

A template version in `packages/templates` may transition from `review_pending` to `approved` (immutable) **only** when all 13 criteria are satisfied and recorded:

1. Every field has a stable lowercase dotted `field_id` and plain-language label.
2. Required, optional, and conditional field rules are explicitly defined.
3. Applicable fact states are defined from the 9-state vocabulary.
4. Units and options are clinically reviewed.
5. No field implies unapproved diagnosis, differential, prescription, dosage, or triage.
6. Qualified clinician reviews terminology and section order.
7. At least five synthetic test cases cover normal, missing, negative, and edge conditions.
8. Deterministic completeness tests pass.
9. Deterministic Case Sheet composer matches the approved sample format.
10. ISBAR and 30-second Viva Cue Card mappings verified.
11. Accessibility (WCAG 2.2 AA) and 360px/390px mobile usability verified.
12. Reviewer name/role, review date, and version number recorded.
13. Status is explicitly set (`draft`, `review_pending`, `approved`, or `retired`).
