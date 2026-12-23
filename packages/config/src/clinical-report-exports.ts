/**
 * CaseQuill — Multi-Style Paragraph Summaries & Multi-Format Clinical Report Exporter.
 *
 * Pure, deterministic, client-and-server safe export builders for:
 *   5 Summary Paragraph Types:
 *     1. Ward Presentation (MBBS rounds oral readout)
 *     2. OPD / Bedside Crisp Note (tight single-paragraph summary)
 *     3. ISBAR Handover Paragraph (senior / resident handover narrative)
 *     4. Discharge / Referral Summary Paragraph (formal inter-department letter)
 *     5. Patient-Friendly Plain Language Paragraph (empathetic counselling copy)
 *
 *   6 File Export Formats:
 *     • .txt  (Plain Text)
 *     • .md   (Markdown)
 *     • .doc  (Microsoft Word / Google Docs rich HTML document)
 *     • .html (Standalone printable HTML dossier)
 *     • .json (Structured portable JSON record)
 *     • .csv  (Spreadsheet logbook table: differentials, investigations & viva)
 */

import type {
  ClinicalIntake,
  ClinicalReportResponse,
  SummaryParagraphKey,
} from './clinical-reasoning.ts';

export interface SummaryParagraphMeta {
  key: SummaryParagraphKey;
  label: string;
  shortLabel: string;
  audience: string;
  description: string;
}

export const SUMMARY_PARAGRAPH_TYPES: SummaryParagraphMeta[] = [
  {
    key: 'wardPresentation',
    label: 'Ward Presentation Paragraph',
    shortLabel: 'Ward Rounds',
    audience: 'MBBS Professor / Examiner',
    description: 'Structured case-presentation paragraph you can read aloud during morning rounds.',
  },
  {
    key: 'opdCrisp',
    label: 'OPD / Bedside Crisp Note',
    shortLabel: 'OPD Crisp',
    audience: 'Fast Chart / Pocket Note',
    description: 'Tight 3–4 sentence clinical paragraph for rapid documentation or revision.',
  },
  {
    key: 'isbarHandover',
    label: 'ISBAR Handover Paragraph',
    shortLabel: 'ISBAR Handover',
    audience: 'Duty Resident / Senior',
    description: 'Identify, Situation, Background, Assessment & Recommendation in one cohesive flow.',
  },
  {
    key: 'dischargeReferral',
    label: 'Discharge / Referral Summary',
    shortLabel: 'Referral / Letter',
    audience: 'Inter-Department Referral',
    description: 'Formal narrative covering history, working impression, pending tests & safety advice.',
  },
  {
    key: 'patientFriendly',
    label: 'Patient-Friendly Summary',
    shortLabel: 'Patient-Friendly',
    audience: 'Patient & Family Counselling',
    description: 'Jargon-free, empathetic plain-language paragraph explaining likely cause and next steps.',
  },
];

export type ClinicalExportFormat = 'txt' | 'md' | 'doc' | 'html' | 'json' | 'csv';

export interface ExportFormatMeta {
  format: ClinicalExportFormat;
  label: string;
  extension: string;
  mimeType: string;
  description: string;
}

export const CLINICAL_EXPORT_FORMATS: ExportFormatMeta[] = [
  {
    format: 'txt',
    label: 'Plain Text',
    extension: 'txt',
    mimeType: 'text/plain;charset=utf-8',
    description: 'WhatsApp, notes & offline print',
  },
  {
    format: 'md',
    label: 'Markdown',
    extension: 'md',
    mimeType: 'text/markdown;charset=utf-8',
    description: 'Notion, Obsidian & study vaults',
  },
  {
    format: 'doc',
    label: 'Word (.doc)',
    extension: 'doc',
    mimeType: 'application/msword;charset=utf-8',
    description: 'Opens cleanly in Word & Google Docs',
  },
  {
    format: 'html',
    label: 'Web Dossier',
    extension: 'html',
    mimeType: 'text/html;charset=utf-8',
    description: 'Standalone styled printable page',
  },
  {
    format: 'json',
    label: 'JSON Data',
    extension: 'json',
    mimeType: 'application/json;charset=utf-8',
    description: 'Structured archive & backup',
  },
  {
    format: 'csv',
    label: 'Excel / CSV',
    extension: 'csv',
    mimeType: 'text/csv;charset=utf-8',
    description: 'Differentials, tests & viva logbook',
  },
];

export function resolveSummaryParagraphs(
  deptName: string,
  intake: ClinicalIntake,
  report: ClinicalReportResponse,
): Record<SummaryParagraphKey, string> {
  if (report.summaryParagraphs) {
    return report.summaryParagraphs;
  }

  // Graceful deterministic synthesis for older saved reports missing summaryParagraphs
  const ageCtx = intake.ageSex ? intake.ageSex : 'This patient';
  const unitCtx = intake.postingUnit ? ` (${intake.postingUnit})` : '';
  const complaintsStr = intake.complaints.join(', ');
  const durStr = intake.duration ? ` of ${intake.duration} duration` : '';
  const keyTests = report.investigations.essentialInitial
    .slice(0, 3)
    .map((i) => i.name)
    .join(', ');
  const topRisks = report.clinicalReasoning.riskFactorsIdentified.length
    ? report.clinicalReasoning.riskFactorsIdentified.join(', ')
    : 'no explicitly reported high-risk factors';
  const redFlagLine = report.urgentSafetyBanner?.active
    ? ` Urgent safety precaution: ${report.urgentSafetyBanner.message}`
    : '';

  return {
    wardPresentation: report.caseSummary,
    opdCrisp: `${ageCtx}${unitCtx}, ${deptName}: presented with ${complaintsStr}${durStr}. Relevant risk factors: ${topRisks}. Provisional history-based impression: ${report.singleLineDiagnosis}. Suggested initial evaluation: ${keyTests || 'targeted examination and baseline workup'}.${redFlagLine}`,
    isbarHandover: `I am presenting a case from ${deptName}${unitCtx}. Situation: ${ageCtx} presenting with ${complaintsStr}${durStr}. Background: ${topRisks}, with history notable for ${report.clinicalReasoning.supportingFindings.slice(0, 3).join('; ') || 'the recorded presenting complaints'}. Assessment: provisional history-based impression is ${report.singleLineDiagnosis}.${redFlagLine} Recommendation: prioritise focused bedside examination and initial investigations (${keyTests || 'targeted workup'}) to confirm and exclude key complications.`,
    dischargeReferral: `Referral / Summary Note (${deptName}${unitCtx}): ${ageCtx} presented with ${complaintsStr}${durStr}. ${report.caseSummary} Based strictly on elicited history, the working provisional impression is ${report.singleLineDiagnosis}. Recommended next diagnostic steps include ${keyTests || 'clinical examination and appropriate investigations'}. Please correlate with physical examination and objective findings.${redFlagLine}`,
    patientFriendly: `Based on the symptoms discussed (${complaintsStr}), the most likely explanation your doctor will check for first is ${report.singleLineDiagnosis}. Because symptoms alone cannot confirm a diagnosis, a physical examination and simple tests (such as ${keyTests || 'targeted tests recommended by your doctor'}) are needed next. Please seek prompt medical care right away if symptoms suddenly worsen or any warning signs appear.`,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildClinicalReportPlainText(
  deptName: string,
  intake: ClinicalIntake,
  report: ClinicalReportResponse,
  summaries: Record<SummaryParagraphKey, string>,
): string {
  const lines: string[] = [
    `CASEQUILL CLINICAL DIAGNOSIS & HISTORY REPORT`,
    `Department: ${deptName}${intake.postingUnit ? ` | Unit/Ward: ${intake.postingUnit}` : ''}`,
    `Patient Context: ${intake.ageSex || 'Not provided'}`,
    `Presenting Complaints: ${intake.complaints.join(', ')}${intake.duration ? ` (${intake.duration})` : ''}`,
    `Generated: ${new Date().toLocaleDateString()}`,
    `============================================================`,
    ``,
    `1. PROVISIONAL SINGLE-LINE DIAGNOSIS`,
    report.singleLineDiagnosis,
    `Basis: ${report.diagnosisBasisLabel}`,
    report.icd11Hint ? `Reference Category (ICD-11 hint): ${report.icd11Hint}` : '',
    report.triageDisposition ? `Suggested Urgency: ${formatTriageLabel(report.triageDisposition)}${report.triageRationale ? ` — ${report.triageRationale}` : ''}` : '',
    ``,
  ].filter((l) => l !== '');

  if (report.urgentSafetyBanner?.active) {
    lines.push(
      `[SAFETY ALERT — ${report.urgentSafetyBanner.urgency.toUpperCase()}]`,
      report.urgentSafetyBanner.message,
      ``,
    );
  }

  lines.push(
    `2. HISTORY OF PRESENTING ILLNESS (HOPI)`,
    report.hopi,
    ``,
    `3. PARAGRAPH SUMMARIES (5 EXPORT STYLES)`,
    ...SUMMARY_PARAGRAPH_TYPES.flatMap((meta) => [
      `--- ${meta.label.toUpperCase()} (${meta.audience}) ---`,
      summaries[meta.key],
      ``,
    ]),
    `4. CLINICAL REASONING & DIFFERENTIALS`,
    report.clinicalReasoning.whyMostProbable,
    ``,
    `Supporting Findings:`,
    ...report.clinicalReasoning.supportingFindings.map((s) => `  • ${s}`),
    ``,
  );

  if (report.differentialMatrix?.length) {
    lines.push(
      `Structured Differential Matrix:`,
      ...report.differentialMatrix.map(
        (d) =>
          `  • ${d.diagnosis} [${d.likelihood.toUpperCase()}]\n    For: ${d.supportingClues.join('; ') || '—'}\n    Against: ${d.againstClues.join('; ') || '—'}\n    Key Differentiator: ${d.keyNextDifferentiator}`,
      ),
      ``,
    );
  } else if (report.clinicalReasoning.alternativesConsidered.length) {
    lines.push(
      `Alternatives Considered:`,
      ...report.clinicalReasoning.alternativesConsidered.map(
        (a) => `  • ${a.diagnosis}: Considered (${a.whyConsidered}); Less likely (${a.whyLessLikely})`,
      ),
      ``,
    );
  }

  if (report.diagnosticCriteriaCheck) {
    lines.push(
      `Diagnostic Criteria Reference: ${report.diagnosticCriteriaCheck.frameworkName}`,
      `  History criteria met: ${report.diagnosticCriteriaCheck.historyCriteriaMet.join('; ') || 'None specified'}`,
      `  Pending exam / lab criteria: ${report.diagnosticCriteriaCheck.pendingExamOrLabCriteria.join('; ') || 'None specified'}`,
      ``,
    );
  }

  if (report.managementPrinciples) {
    lines.push(
      `Educational Management & Safety Principles:`,
      ...report.managementPrinciples.initialPriorities.map((p) => `  • Priority: ${p}`),
      ...report.managementPrinciples.redFlagReturnPrecautions.map((p) => `  • Return precaution: ${p}`),
      ``,
    );
  }

  lines.push(
    `5. PRIORITISED INVESTIGATIONS`,
    `Essential Initial:`,
    ...report.investigations.essentialInitial.map(
      (i) => `  • ${i.name} — ${i.whyIndicated} (Helps: ${i.identifiesOrExcludes})`,
    ),
    ``,
  );

  if (report.investigations.conditionalAdvanced.length) {
    lines.push(
      `Conditional / Advanced:`,
      ...report.investigations.conditionalAdvanced.map(
        (i) => `  • ${i.name} — ${i.whyIndicated} (Helps: ${i.identifiesOrExcludes})`,
      ),
      ``,
    );
  }

  lines.push(
    `6. EXAMINER VIVA QUESTIONS (${report.vivaQuestions.length})`,
    ...report.vivaQuestions.map(
      (v, idx) => `${idx + 1}. [${v.category}] ${v.question}\n   Answer: ${v.answer}`,
    ),
    ``,
    `Note: ${report.clinicalReasoning.confirmationNote}`,
  );

  return lines.join('\n');
}

export function buildClinicalReportMarkdownExtended(
  deptName: string,
  intake: ClinicalIntake,
  report: ClinicalReportResponse,
  summaries: Record<SummaryParagraphKey, string>,
): string {
  const specializedLines = Object.entries(intake.specializedDetails ?? {}).map(
    ([label, value]) => `- **${label}:** ${value}`,
  );

  const lines: string[] = [
    `# CaseQuill Clinical Diagnosis Report — ${deptName}`,
    '',
    intake.postingUnit ? `**Posting Unit / Ward:** ${intake.postingUnit}` : '',
    `**Presenting Complaints:** ${intake.complaints.join(', ')}${intake.duration ? ` (${intake.duration})` : ''}`,
    intake.ageSex ? `**Patient Context:** ${intake.ageSex}` : '',
    report.icd11Hint ? `**ICD-11 Reference Hint:** ${report.icd11Hint}` : '',
    report.triageDisposition
      ? `**Suggested Disposition:** ${formatTriageLabel(report.triageDisposition)}`
      : '',
    specializedLines.length ? `**Department Intake Details:**\n${specializedLines.join('\n')}` : '',
    '',
    `## 1. Provisional Single-Line Diagnosis`,
    `> **${report.singleLineDiagnosis}**`,
    `*${report.diagnosisBasisLabel}*`,
    '',
  ].filter((l) => l !== '');

  if (report.urgentSafetyBanner?.active) {
    lines.push(
      `> **${report.urgentSafetyBanner.urgency.toUpperCase()} SAFETY ALERT:** ${report.urgentSafetyBanner.message}`,
      '',
    );
  }

  lines.push(
    '## 2. Complete Chronological HOPI',
    report.hopi,
    '',
    '## 3. Ready-to-Use Paragraph Summaries',
    ...SUMMARY_PARAGRAPH_TYPES.flatMap((meta) => [
      `### ${meta.label} *(${meta.audience})*`,
      summaries[meta.key],
      '',
    ]),
    '## 4. Focused Clinical Reasoning',
    report.clinicalReasoning.whyMostProbable,
    '',
  );

  if (report.differentialMatrix?.length) {
    lines.push(
      '| Differential Diagnosis | Likelihood | Supporting Clues | Against Clues | Key Next Differentiator |',
      '| --- | --- | --- | --- | --- |',
      ...report.differentialMatrix.map(
        (d) =>
          `| **${d.diagnosis}** | ${d.likelihood.toUpperCase()} | ${d.supportingClues.join('; ')} | ${d.againstClues.join('; ')} | ${d.keyNextDifferentiator} |`,
      ),
      '',
    );
  }

  if (report.diagnosticCriteriaCheck) {
    lines.push(
      `### Clinical Criteria Check: ${report.diagnosticCriteriaCheck.frameworkName}`,
      '- **History criteria met:** ' + (report.diagnosticCriteriaCheck.historyCriteriaMet.join('; ') || 'None specified'),
      '- **Pending exam / lab criteria:** ' + (report.diagnosticCriteriaCheck.pendingExamOrLabCriteria.join('; ') || 'None specified'),
      '',
    );
  }

  if (report.managementPrinciples) {
    lines.push(
      '### Initial Management & Safety Principles (Educational)',
      ...report.managementPrinciples.initialPriorities.map((p) => `- ${p}`),
      '',
      '**Red-Flag Return Precautions:**',
      ...report.managementPrinciples.redFlagReturnPrecautions.map((p) => `- ${p}`),
      '',
    );
  }

  lines.push(
    '## 5. Prioritised Investigations',
    '**Essential Initial:**',
    ...report.investigations.essentialInitial.map(
      (i) => `- **${i.name}** — ${i.whyIndicated} *(Identifies/Excludes: ${i.identifiesOrExcludes})*`,
    ),
    '',
  );

  if (report.investigations.conditionalAdvanced.length) {
    lines.push(
      '**Conditional / Advanced:**',
      ...report.investigations.conditionalAdvanced.map(
        (i) => `- **${i.name}** — ${i.whyIndicated} *(Identifies/Excludes: ${i.identifiesOrExcludes})*`,
      ),
      '',
    );
  }

  lines.push(
    '## 6. Examiner Viva Preparation',
    ...report.vivaQuestions.map(
      (v, idx) => `${idx + 1}. **[${v.category}] ${v.question}**\n   - *Answer:* ${v.answer}`,
    ),
    '',
    `_${report.clinicalReasoning.confirmationNote}_`,
  );

  return lines.join('\n');
}

export function buildClinicalReportHtmlDocument(
  deptName: string,
  intake: ClinicalIntake,
  report: ClinicalReportResponse,
  summaries: Record<SummaryParagraphKey, string>,
  options?: { forWord?: boolean },
): string {
  const wordNs = options?.forWord
    ? `xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"`
    : '';
  const specializedRows = Object.entries(intake.specializedDetails ?? {})
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 10px;border:1px solid #d5e0e0;font-weight:600;background:#f4f7f7;width:36%;">${escapeHtml(k)}</td><td style="padding:6px 10px;border:1px solid #d5e0e0;">${escapeHtml(v)}</td></tr>`,
    )
    .join('');

  const summaryBlocks = SUMMARY_PARAGRAPH_TYPES.map(
    (meta) => `
      <div style="margin-bottom:14px;padding:12px 14px;border:1px solid #d5e0e0;border-left:4px solid #0f6b66;border-radius:6px;background:#fbfdfd;">
        <div style="font-size:11px;font-weight:700;color:#0f6b66;text-transform:uppercase;letter-spacing:0.04em;">${escapeHtml(meta.label)} · ${escapeHtml(meta.audience)}</div>
        <p style="margin:6px 0 0;font-size:13px;line-height:1.6;color:#172b36;">${escapeHtml(summaries[meta.key])}</p>
      </div>`,
  ).join('');

  const diffRows = report.differentialMatrix?.length
    ? report.differentialMatrix
        .map(
          (d) => `
        <tr>
          <td style="padding:7px 9px;border:1px solid #d5e0e0;font-weight:700;">${escapeHtml(d.diagnosis)}</td>
          <td style="padding:7px 9px;border:1px solid #d5e0e0;text-transform:uppercase;font-size:11px;font-weight:700;">${escapeHtml(d.likelihood)}</td>
          <td style="padding:7px 9px;border:1px solid #d5e0e0;">${escapeHtml(d.supportingClues.join('; '))}</td>
          <td style="padding:7px 9px;border:1px solid #d5e0e0;">${escapeHtml(d.againstClues.join('; '))}</td>
          <td style="padding:7px 9px;border:1px solid #d5e0e0;">${escapeHtml(d.keyNextDifferentiator)}</td>
        </tr>`,
        )
        .join('')
    : '';

  const invRows = [
    ...report.investigations.essentialInitial.map((i) => ({ ...i, tier: 'Essential' })),
    ...report.investigations.conditionalAdvanced.map((i) => ({ ...i, tier: 'Conditional' })),
  ]
    .map(
      (i) => `
      <tr>
        <td style="padding:6px 9px;border:1px solid #d5e0e0;font-weight:700;">${escapeHtml(i.tier)}</td>
        <td style="padding:6px 9px;border:1px solid #d5e0e0;font-weight:600;">${escapeHtml(i.name)}</td>
        <td style="padding:6px 9px;border:1px solid #d5e0e0;">${escapeHtml(i.whyIndicated)}</td>
        <td style="padding:6px 9px;border:1px solid #d5e0e0;">${escapeHtml(i.identifiesOrExcludes)}</td>
      </tr>`,
    )
    .join('');

  const vivaBlocks = report.vivaQuestions
    .map(
      (v, idx) => `
      <div style="margin-bottom:10px;padding:10px 12px;border:1px solid #d5e0e0;border-radius:6px;">
        <div style="font-size:11px;font-weight:700;color:#0f6b66;">Q${idx + 1} · ${escapeHtml(v.category)}</div>
        <div style="font-size:13px;font-weight:700;margin:3px 0;color:#172b36;">${escapeHtml(v.question)}</div>
        <div style="font-size:12.5px;color:#2c404c;line-height:1.55;">${escapeHtml(v.answer)}</div>
      </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en" ${wordNs}>
<head>
<meta charset="utf-8" />
<title>CaseQuill Report — ${escapeHtml(deptName)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #172b36; max-width: 860px; margin: 0 auto; padding: 28px 24px; line-height: 1.5; }
  h1 { font-size: 22px; margin: 0 0 6px; color: #0f6b66; }
  h2 { font-size: 16px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #e6f3f1; color: #172b36; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-top: 6px; }
  th { padding: 7px 9px; border: 1px solid #d5e0e0; background: #0f6b66; color: #fff; text-align: left; font-size: 11.5px; }
  .banner { background: #0f6b66; color: #fff; padding: 18px 20px; border-radius: 10px; margin: 12px 0 18px; }
  .alert { background: #fcedea; border: 1px solid #c53030; color: #7a1e18; padding: 12px 14px; border-radius: 8px; margin-bottom: 14px; font-size: 13px; }
  @media print { body { padding: 12px; } }
</style>
</head>
<body>
  <div style="border-bottom:2px solid #0f6b66;padding-bottom:10px;margin-bottom:14px;">
    <h1>CaseQuill Clinical Reasoning &amp; Diagnosis Dossier</h1>
    <div style="font-size:12.5px;color:#526571;">
      <strong>${escapeHtml(deptName)}</strong>${intake.postingUnit ? ` · ${escapeHtml(intake.postingUnit)}` : ''}
      · ${escapeHtml(intake.ageSex || 'Age/sex not specified')}
      · Generated ${escapeHtml(new Date().toLocaleDateString())}
    </div>
  </div>

  ${report.urgentSafetyBanner?.active ? `<div class="alert"><strong>${escapeHtml(report.urgentSafetyBanner.urgency.toUpperCase())} SAFETY ALERT:</strong> ${escapeHtml(report.urgentSafetyBanner.message)}</div>` : ''}

  <div class="banner">
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;opacity:0.9;">Provisional Single-Line Clinical Diagnosis · ${escapeHtml(report.diagnosisBasisLabel)}</div>
    <div style="font-size:19px;font-weight:700;margin-top:6px;">${escapeHtml(report.singleLineDiagnosis)}</div>
    <div style="font-size:12px;margin-top:6px;opacity:0.92;">
      Complaints: ${escapeHtml(intake.complaints.join(', '))}${intake.duration ? ` (${escapeHtml(intake.duration)})` : ''}
      ${report.icd11Hint ? ` · ICD-11 Hint: ${escapeHtml(report.icd11Hint)}` : ''}
      ${report.triageDisposition ? ` · Disposition: ${escapeHtml(formatTriageLabel(report.triageDisposition))}` : ''}
    </div>
  </div>

  ${specializedRows ? `<h2>Department-Specific Intake Record</h2><table>${specializedRows}</table>` : ''}

  <h2>Complete Chronological HOPI</h2>
  <p style="font-size:13px;line-height:1.65;white-space:pre-line;">${escapeHtml(report.hopi)}</p>

  <h2>Export Paragraph Summaries (5 Formats)</h2>
  ${summaryBlocks}

  <h2>Clinical Reasoning &amp; Differential Matrix</h2>
  <p style="font-size:13px;line-height:1.6;">${escapeHtml(report.clinicalReasoning.whyMostProbable)}</p>
  ${diffRows ? `<table><thead><tr><th>Differential</th><th>Likelihood</th><th>Supporting</th><th>Against</th><th>Key Differentiator</th></tr></thead><tbody>${diffRows}</tbody></table>` : ''}

  ${report.diagnosticCriteriaCheck ? `
  <h2>Diagnostic Criteria Check — ${escapeHtml(report.diagnosticCriteriaCheck.frameworkName)}</h2>
  <ul style="font-size:12.5px;">
    <li><strong>History Criteria Met:</strong> ${escapeHtml(report.diagnosticCriteriaCheck.historyCriteriaMet.join('; ') || 'None specified')}</li>
    <li><strong>Pending Exam / Lab Criteria:</strong> ${escapeHtml(report.diagnosticCriteriaCheck.pendingExamOrLabCriteria.join('; ') || 'None specified')}</li>
  </ul>` : ''}

  <h2>Prioritised Investigations</h2>
  <table><thead><tr><th>Tier</th><th>Investigation</th><th>Why Indicated</th><th>Identifies / Excludes</th></tr></thead><tbody>${invRows}</tbody></table>

  <h2>Examiner Viva Preparation (${report.vivaQuestions.length} Q&amp;As)</h2>
  ${vivaBlocks}

  <p style="font-size:11.5px;color:#526571;font-style:italic;border-top:1px solid #d5e0e0;padding-top:10px;margin-top:20px;">
    ${escapeHtml(report.clinicalReasoning.confirmationNote)} — Educational de-identified study document generated with CaseQuill.
  </p>
</body>
</html>`;
}

export function buildClinicalReportCsv(
  deptName: string,
  intake: ClinicalIntake,
  report: ClinicalReportResponse,
  summaries: Record<SummaryParagraphKey, string>,
): string {
  const rows: string[][] = [['Section', 'Category / Tier', 'Title / Question', 'Detail / Answer', 'Extra Notes']];
  rows.push([
    'Overview',
    deptName,
    intake.postingUnit || 'General Unit',
    report.singleLineDiagnosis,
    report.icd11Hint || report.diagnosisBasisLabel,
  ]);

  for (const meta of SUMMARY_PARAGRAPH_TYPES) {
    rows.push(['Summary Paragraph', meta.audience, meta.label, summaries[meta.key], '']);
  }

  if (report.differentialMatrix?.length) {
    for (const d of report.differentialMatrix) {
      rows.push([
        'Differential Matrix',
        d.likelihood.toUpperCase(),
        d.diagnosis,
        `For: ${d.supportingClues.join('; ')} | Against: ${d.againstClues.join('; ')}`,
        d.keyNextDifferentiator,
      ]);
    }
  } else {
    for (const a of report.clinicalReasoning.alternativesConsidered) {
      rows.push([
        'Differential',
        'Considered',
        a.diagnosis,
        a.whyConsidered,
        `Less likely: ${a.whyLessLikely}`,
      ]);
    }
  }

  for (const inv of report.investigations.essentialInitial) {
    rows.push(['Investigation', 'Essential Initial', inv.name, inv.whyIndicated, inv.identifiesOrExcludes]);
  }
  for (const inv of report.investigations.conditionalAdvanced) {
    rows.push(['Investigation', 'Conditional / Advanced', inv.name, inv.whyIndicated, inv.identifiesOrExcludes]);
  }
  for (const v of report.vivaQuestions) {
    rows.push(['Viva Q&A', v.category, v.question, v.answer, v.examinerTip || '']);
  }

  return rows.map((cols) => cols.map(escapeCsvCell).join(',')).join('\r\n');
}

export function formatTriageLabel(disposition: NonNullable<ClinicalReportResponse['triageDisposition']>): string {
  switch (disposition) {
    case 'emergency_casualty':
      return 'Emergency / Casualty Evaluation';
    case 'same_day_urgent':
      return 'Same-Day Urgent Review';
    case 'routine_opd':
    default:
      return 'Routine OPD Evaluation';
  }
}

export function buildClinicalExportArtifact(args: {
  format: ClinicalExportFormat;
  deptName: string;
  intake: ClinicalIntake;
  report: ClinicalReportResponse;
  summaries: Record<SummaryParagraphKey, string>;
}): { filename: string; mimeType: string; content: string } {
  const slug = args.deptName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const dateStamp = new Date().toISOString().slice(0, 10);
  const meta = CLINICAL_EXPORT_FORMATS.find((m) => m.format === args.format) ?? CLINICAL_EXPORT_FORMATS[0];
  const filename = `casequill-${slug}-${dateStamp}.${meta.extension}`;

  switch (args.format) {
    case 'txt':
      return {
        filename,
        mimeType: meta.mimeType,
        content: buildClinicalReportPlainText(args.deptName, args.intake, args.report, args.summaries),
      };
    case 'md':
      return {
        filename,
        mimeType: meta.mimeType,
        content: buildClinicalReportMarkdownExtended(args.deptName, args.intake, args.report, args.summaries),
      };
    case 'doc':
      return {
        filename,
        mimeType: meta.mimeType,
        content: buildClinicalReportHtmlDocument(args.deptName, args.intake, args.report, args.summaries, {
          forWord: true,
        }),
      };
    case 'html':
      return {
        filename,
        mimeType: meta.mimeType,
        content: buildClinicalReportHtmlDocument(args.deptName, args.intake, args.report, args.summaries),
      };
    case 'csv':
      return {
        filename,
        mimeType: meta.mimeType,
        content: buildClinicalReportCsv(args.deptName, args.intake, args.report, args.summaries),
      };
    case 'json':
    default:
      return {
        filename,
        mimeType: meta.mimeType,
        content: JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            platform: 'CaseQuill Clinical Reasoning & Diagnosis Platform',
            department: args.deptName,
            intake: args.intake,
            report: { ...args.report, summaryParagraphs: args.summaries },
          },
          null,
          2,
        ),
      };
  }
}
