import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  XCircle,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { AtsCheckCategory, AtsReport, DocumentMode, Language } from '../types/pilot';

interface AtsInspectorPaneProps {
  lang: Language;
  report: AtsReport;
  mode: 'ats' | 'plaintext';
  documentMode?: DocumentMode;
}

export const AtsInspectorPane: React.FC<AtsInspectorPaneProps> = ({
  lang,
  report,
  mode,
  documentMode = 'cv',
}) => {
  const [copied, setCopied] = useState(false);
  const t = TRANSLATIONS[lang].ats;

  const handleCopyPlainText = async () => {
    try {
      await navigator.clipboard.writeText(report.extractedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  if (mode === 'plaintext') {
    return (
      <div className="plaintext-wrap">
        <div className="plaintext-info">
          <div>
            <strong>{t.plaintextTitle}</strong> —{' '}
            {documentMode === 'cover-letter' ? t.plaintextDescCoverLetter : t.plaintextDesc}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <span className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
              {report.wordCount} {t.words} · {report.charCount} {t.chars}
            </span>
            <button
              id="copy-plaintext-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCopyPlainText}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? t.copied : t.copyText}</span>
            </button>
          </div>
        </div>

        <pre className="plaintext-output" id="ats-plaintext-output">
          {report.extractedText || t.emptyPlaintext}
        </pre>
      </div>
    );
  }

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (report.score / 100) * circumference;

  const ringColor =
    report.grade === 'critical'
      ? 'var(--status-error)'
      : report.grade === 'needs-work'
        ? 'var(--status-warn)'
        : 'var(--status-pass)';

  const categories: AtsCheckCategory[] = ['structure', 'formatting', 'aviation'];

  return (
    <div className="inspector-scroll">
      <div className="ats-hero">
        <div className="score-ring" aria-label={`ATS ${report.score}/100`}>
          <svg width="78" height="78" viewBox="0 0 78 78">
            <circle
              cx="39"
              cy="39"
              r={radius}
              fill="none"
              stroke="var(--border-light)"
              strokeWidth="6.5"
            />
            <circle
              cx="39"
              cy="39"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: 'stroke-dashoffset 260ms ease' }}
            />
          </svg>
          <div className="score-ring-value">
            <span className="score-ring-num" style={{ color: ringColor }}>
              {report.score}
            </span>
            <span className="score-ring-max">/100</span>
          </div>
        </div>

        <div className="ats-hero-info">
          <h2>{report.gradeLabel}</h2>
          <p>{documentMode === 'cover-letter' ? t.heroDescCoverLetter : t.heroDesc}</p>
          <div className="ats-counters">
            <span className="counter-chip error">
              <XCircle size={13} /> {report.errorCount} {t.errors}
            </span>
            <span className="counter-chip warn">
              <AlertTriangle size={13} /> {report.warningCount} {t.warnings}
            </span>
            <span className="counter-chip pass">
              <CheckCircle2 size={13} /> {report.passCount} {t.passed}
            </span>
            <span
              className="mono"
              style={{ fontSize: '11.5px', color: 'var(--ink-muted)', marginLeft: '4px' }}
            >
              {report.wordCount} {t.words}
            </span>
          </div>
        </div>
      </div>

      {categories.map((cat) => {
        const items = report.checks.filter((c) => c.category === cat);
        if (items.length === 0) return null;
        return (
          <div key={cat}>
            <div className="ats-group-title">{t.categories[cat]}</div>
            <div className="check-list">
              {items.map((item) => (
                <div key={item.id} className={`check-item status-${item.status}`}>
                  <div className={`check-icon ${item.status}`}>
                    {item.status === 'pass' && <CheckCircle2 size={17} />}
                    {item.status === 'warning' && <AlertTriangle size={17} />}
                    {item.status === 'error' && <XCircle size={17} />}
                  </div>
                  <div className="check-body">
                    <p className="check-title">{item.title}</p>
                    <p className="check-message">{item.message}</p>
                    {item.suggestion && (
                      <p className="check-suggestion">
                        <strong>{t.recommendation}</strong> {item.suggestion}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <div className="keyword-panel">
        <h3>
          {t.keywordsTitle(
            report.detectedKeywords.length,
            report.detectedKeywords.length + report.missingKeywords.length
          )}
        </h3>
        <div className="keyword-chips">
          {report.detectedKeywords.map((kw) => (
            <span key={kw} className="kw-chip found">
              <Check size={12} /> {kw}
            </span>
          ))}
          {report.missingKeywords.map((kw) => (
            <span key={kw} className="kw-chip missing">
              <AlertTriangle size={12} /> {t.missingPrefix} {kw}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
