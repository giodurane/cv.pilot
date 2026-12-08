import React, { useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { html as htmlLang } from '@codemirror/lang-html';
import { EditorView } from '@codemirror/view';
import { Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { getAviationSnippets } from '../templates/renderTemplates';
import type { DocumentMode, Language } from '../types/pilot';
import { sanitizeHtml } from '../utils/htmlSanitizer';

interface HtmlEditorPaneProps {
  lang: Language;
  value: string;
  onChange: (nextHtml: string) => void;
  isCustomHtml: boolean;
  onResyncFromForm: () => void;
  documentMode?: DocumentMode;
}

export const HtmlEditorPane: React.FC<HtmlEditorPaneProps> = ({
  lang,
  value,
  onChange,
  isCustomHtml,
  onResyncFromForm,
  documentMode = 'cv',
}) => {
  const [copied, setCopied] = useState(false);
  const t = TRANSLATIONS[lang].htmlEditor;
  const snippets = useMemo(() => getAviationSnippets(lang), [lang]);

  const extensions = useMemo(
    () => [
      htmlLang({ autoCloseTags: true, matchClosingTags: true }),
      EditorView.lineWrapping,
      EditorView.domEventHandlers({
        paste(event, view) {
          const pasted = event.clipboardData?.getData('text/plain') ?? '';
          if (!pasted || !pasted.includes('<')) {
            return false;
          }
          const sanitized = sanitizeHtml(pasted);
          event.preventDefault();
          view.dispatch(view.state.replaceSelection(sanitized));
          return true;
        },
      }),
    ],
    []
  );

  const lineCount = useMemo(() => value.split('\n').length, [value]);

  const handleInsertSnippet = (snippetCode: string) => {
    const closingMainIdx = value.lastIndexOf('</main>');
    if (closingMainIdx !== -1) {
      const updated = `${value.slice(0, closingMainIdx)}\n${snippetCode}\n  ${value.slice(closingMainIdx)}`;
      onChange(sanitizeHtml(updated));
      return;
    }

    const closingBodyIdx = value.lastIndexOf('</body>');
    if (closingBodyIdx !== -1) {
      const updated = `${value.slice(0, closingBodyIdx)}\n${snippetCode}\n${value.slice(closingBodyIdx)}`;
      onChange(sanitizeHtml(updated));
      return;
    }

    onChange(sanitizeHtml(`${value}\n\n${snippetCode}`));
  };

  const handleBlur = () => {
    const sanitized = sanitizeHtml(value);
    if (sanitized !== value) {
      onChange(sanitized);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="html-editor-wrap">
      <div className="snippet-bar">
        {documentMode === 'cv' ? (
          <div className="snippet-group">
            <span className="snippet-label">
              <Sparkles size={11} style={{ verticalAlign: '-1px', marginRight: '3px' }} />
              {t.blocksLabel}
            </span>
            {snippets.map((snippet) => (
              <button
                key={snippet.id}
                type="button"
                className="snippet-chip"
                title={snippet.description}
                onClick={() => handleInsertSnippet(snippet.code)}
              >
                {snippet.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="snippet-group" />
        )}

        <div className="snippet-group">
          {isCustomHtml && (
            <button
              id="resync-html-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onResyncFromForm}
              title={t.regenerateTitle}
            >
              <RefreshCw size={12} />
              <span>{t.regenerateFromForm}</span>
            </button>
          )}
          <button
            id="copy-html-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCopy}
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? t.copied : t.copyHtml}</span>
          </button>
        </div>
      </div>

      <div className="codemirror-host" id="html-code-editor">
        <CodeMirror
          value={value}
          height="100%"
          extensions={extensions}
          onChange={onChange}
          onBlur={handleBlur}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            foldGutter: true,
            autocompletion: true,
            bracketMatching: true,
            closeBrackets: true,
          }}
        />
      </div>

      <div className="html-statusbar">
        <span>{t.statusLeft}</span>
        <span className="mono">
          {lineCount} {t.lines} · {value.length.toLocaleString(lang === 'en' ? 'en-US' : 'es-ES')}{' '}
          {t.chars}
        </span>
      </div>
    </div>
  );
};
