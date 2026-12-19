import React from 'react';
import { composeCaseSheet, composeCueCard } from '@casequill/composer';
import type { LocalCaseRecord, TemplateDefinition } from '@casequill/schemas';

export type PrintMode = 'case_sheet' | 'cue_card';

export interface PrintDocumentProps {
  record: LocalCaseRecord | null;
  template: TemplateDefinition | null;
  mode: PrintMode;
}

/**
 * Clean A4 printable representation visible ONLY under @media print.
 */
export const PrintDocument: React.FC<PrintDocumentProps> = ({ record, template, mode }) => {
  if (!record || !template) return null;

  if (mode === 'cue_card') {
    const cue = composeCueCard(record, template);
    return (
      <div id="casequill-print-document" aria-hidden="true">
        <div style={{ borderBottom: '1px solid #172B36', paddingBottom: '8pt', marginBottom: '12pt', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12pt' }}>
          <div>
            {record.isSyntheticSample && (
              <div style={{ fontWeight: 700, fontSize: '9pt', marginBottom: '4pt' }}>
                SYNTHETIC — NOT A REAL PATIENT
              </div>
            )}
            <div style={{ fontSize: '9pt', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              CaseQuill • 30-Second Viva Cue Card • {cue.caseRef}
            </div>
            <h1 style={{ fontSize: '15pt', fontWeight: 700, margin: '4pt 0 2pt' }}>{cue.title}</h1>
            <div style={{ fontSize: '8.5pt' }}>{template.reviewNotice}</div>
          </div>
          <img
            src="/brand/casequill-mark-128.png"
            alt=""
            style={{ width: '34pt', height: '34pt', objectFit: 'contain', flexShrink: 0 }}
          />
        </div>

        <div className="print-section">
          <h2 style={{ fontSize: '10.5pt', fontWeight: 700, marginBottom: '4pt' }}>
            Chief Complaints Entered
          </h2>
          {cue.chiefComplaints.length > 0 ? (
            <ul style={{ paddingLeft: '14pt', margin: 0 }}>
              {cue.chiefComplaints.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          ) : (
            <p>Not entered</p>
          )}
        </div>

        <div className="print-section">
          <h2 style={{ fontSize: '10.5pt', fontWeight: 700, marginBottom: '4pt' }}>Vitals Entered</h2>
          {cue.vitals.length > 0 ? (
            <p>{cue.vitals.map((v) => `${v.label}: ${v.value}`).join('  |  ')}</p>
          ) : (
            <p>No vitals entered</p>
          )}
        </div>

        <div className="print-section">
          <h2 style={{ fontSize: '10.5pt', fontWeight: 700, marginBottom: '4pt' }}>
            Entered Positive Findings
          </h2>
          {cue.positiveFindings.length > 0 ? (
            <ul style={{ paddingLeft: '14pt', margin: 0 }}>
              {cue.positiveFindings.map((p, idx) => (
                <li key={idx}>{p}</li>
              ))}
            </ul>
          ) : (
            <p>None entered</p>
          )}
        </div>

        <div className="print-section">
          <h2 style={{ fontSize: '10.5pt', fontWeight: 700, marginBottom: '4pt' }}>
            Confirmed Pertinent Negatives
          </h2>
          {cue.pertinentNegatives.length > 0 ? (
            <ul style={{ paddingLeft: '14pt', margin: 0 }}>
              {cue.pertinentNegatives.map((n, idx) => (
                <li key={idx}>{n}</li>
              ))}
            </ul>
          ) : (
            <p>None explicitly marked</p>
          )}
        </div>

        <div style={{ borderTop: '1px solid #999', paddingTop: '6pt', marginTop: '12pt', fontSize: '8.5pt' }}>
          {cue.footerNotice} • User-prepared learning/documentation note — verify before use.
        </div>
      </div>
    );
  }

  const sheet = composeCaseSheet(record, template);
  return (
    <div id="casequill-print-document" aria-hidden="true">
      <div style={{ borderBottom: '1px solid #172B36', paddingBottom: '8pt', marginBottom: '12pt', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12pt' }}>
        <div>
          {sheet.isSyntheticSample && (
            <div style={{ fontWeight: 700, fontSize: '9pt', marginBottom: '4pt' }}>
              SYNTHETIC — NOT A REAL PATIENT
            </div>
          )}
          <div style={{ fontSize: '9pt', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            CaseQuill • {sheet.departmentName} • {sheet.templateName} (v{sheet.templateVersion}) • {sheet.caseRef}
          </div>
          <h1 style={{ fontSize: '15pt', fontWeight: 700, margin: '4pt 0 2pt' }}>{sheet.title}</h1>
          <div style={{ fontSize: '8.5pt' }}>{sheet.reviewNotice}</div>
        </div>
        <img
          src="/brand/casequill-mark-128.png"
          alt=""
          style={{ width: '34pt', height: '34pt', objectFit: 'contain', flexShrink: 0 }}
        />
      </div>

      {sheet.sections.map((section) => (
        <div key={section.sectionId} className="print-section">
          <h2
            style={{
              fontSize: '10.5pt',
              fontWeight: 700,
              textTransform: 'uppercase',
              borderBottom: '0.5pt solid #ccc',
              paddingBottom: '2pt',
              marginBottom: '4pt',
            }}
          >
            {section.title}
          </h2>
          {section.lines.map((line) => (
            <div key={line.fieldId} style={{ marginBottom: '3pt' }}>
              <strong>{line.label}:</strong> {line.renderedText}
            </div>
          ))}
        </div>
      ))}

      <div style={{ borderTop: '1px solid #999', paddingTop: '6pt', marginTop: '12pt', fontSize: '8.5pt' }}>
        {sheet.disclaimer}
      </div>
    </div>
  );
};
