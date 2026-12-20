# Medicine Template Authoring Worksheet (Clinician Review Pending)

> **Status:** `Draft template — clinical review pending`  
> Per PRD Section 8, the template engine does not invent clinical content. Qualified Indian General Medicine clinicians must author and independently review the final field list before `reviewStatus` can change to `approved`.

## Clinician Review Scope Checklist
- [ ] **Case type & learning objective:** General Medicine Long Case (`medicine.long_case` v1) & 90-Second Quick Note (`medicine.quick_note` v1)
- [ ] **Presenting complaints & chronology:** Exact ordering and duration conventions
- [ ] **History of presenting illness (HPI):** Required vs optional prompts and pertinent negatives
- [ ] **Past, family, personal, medication & allergy history:** Exact wording and local Indian ward conventions
- [ ] **General examination & vitals:** Units (`/min`, `mmHg`, `°F`, `%`) and candidate bedside chips (`Pallor`, `Icterus`, `Cyanosis`, `Clubbing`, `Lymphadenopathy`, `Pedal oedema`) — confirm no chip auto-selects positive or normal
- [ ] **Systemic examination:** CVS, Respiratory, Abdomen, CNS section breakdown
- [ ] **Investigations (text-entered only):** Confirm text-summary fields (zero photo/OCR upload)
- [ ] **User-written assessment & plan:** Confirm zero diagnostic or treatment prompting
- [ ] **Missing-information rules & presentation order:** Verify neutral wording and 3/7/15-minute presentation flow
- [ ] **ISBAR mapping:** Confirm strict source-only I/S/B and explicit `Not entered` for blank A/R
- [ ] **Unsafe wording check:** Confirm zero diagnostic, prognostic, dosage, or triage implications
