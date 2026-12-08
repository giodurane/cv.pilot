import { useMemo } from 'react';
import type { AtsReport, DocumentMode, Language, PilotCVData } from '../types/pilot';
import { analyzeHtmlForAts } from '../utils/atsAnalyzer';
import { analyzeCoverLetterForAts } from '../utils/coverLetterAts';

export interface UseAtsAnalysisParams {
  documentMode: DocumentMode;
  activeHtml: string;
  pilotData: PilotCVData;
  targetKeywords: string;
  lang: Language;
}

export function useAtsAnalysis({
  documentMode,
  activeHtml,
  pilotData,
  targetKeywords,
  lang,
}: UseAtsAnalysisParams): AtsReport {
  return useMemo(() => {
    if (documentMode === 'cover-letter') {
      return analyzeCoverLetterForAts(activeHtml, pilotData, targetKeywords, lang);
    }
    return analyzeHtmlForAts(activeHtml, lang);
  }, [activeHtml, documentMode, lang, pilotData, targetKeywords]);
}
