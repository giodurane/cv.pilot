import type { AtsCheckItem, AtsReport, Language, PilotCVData } from '../types/pilot';
import { extractAtsPlainText, hasPhoneNumber } from './atsAnalyzer';

const SAFE_ATS_FONTS = new Set([
  'arial',
  'helvetica',
  'calibri',
  'cambria',
  'georgia',
  'times new roman',
  'times',
  'verdana',
  'tahoma',
  'trebuchet ms',
  'garamond',
  'segoe ui',
  'roboto',
  'inter',
  'lato',
  'open sans',
  'sans-serif',
  'serif',
  'monospace',
  'system-ui',
  '-apple-system',
  'blinkmacsystemfont',
]);

const RISKY_LAYOUT_RULES: Array<{ label: string; pattern: RegExp }> = [
  { label: 'display: grid', pattern: /display\s*:\s*(inline-)?grid/i },
  { label: 'column-count', pattern: /column-count\s*:|\bcolumns\s*:/i },
  { label: 'float', pattern: /float\s*:\s*(left|right)/i },
  { label: 'position: absolute/fixed', pattern: /position\s*:\s*(absolute|fixed)/i },
];

const SALUTATION_PATTERN =
  /(?:^|\n)\s*(dear\b|to whom it may concern\b|hello\b|hi\b|estimad[oa]s?\b|a quien corresponda\b|distinguid[oa]s?\b|hola\b)/im;

const SIGN_OFF_PATTERN =
  /\b(sincerely|yours faithfully|yours sincerely|best regards|kind regards|warm regards|regards|respectfully|atentamente|cordialmente|un saludo|saludos cordiales)\b/i;

function pick(lang: Language, enText: string, esText: string): string {
  return lang === 'en' ? enText : esText;
}

function collectCssText(doc: Document): string {
  const styleBlocks = Array.from(doc.querySelectorAll('style'))
    .map((s) => s.textContent ?? '')
    .join('\n');
  const inlineStyles = Array.from(doc.querySelectorAll('[style]'))
    .map((el) => el.getAttribute('style') ?? '')
    .join('\n');
  return `${styleBlocks}\n${inlineStyles}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseTargetKeywords(rawKeywords: string): string[] {
  const tokens = rawKeywords
    .split(/[,;\n]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const token of tokens) {
    const key = token.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(token);
    }
  }
  return unique;
}

function keywordMatchesText(keyword: string, text: string): boolean {
  const normalizedKeyword = keyword.trim().replace(/\s+/g, ' ');
  if (!normalizedKeyword) return false;
  const normalizedText = text.replace(/\s+/g, ' ');
  const escaped = escapeRegExp(normalizedKeyword);
  const prefix = /^[\p{L}\p{N}]/u.test(normalizedKeyword) ? '(?:^|[^\\p{L}\\p{N}])' : '';
  const suffix = /[\p{L}\p{N}]$/u.test(normalizedKeyword) ? '(?:$|[^\\p{L}\\p{N}])' : '';
  const pattern = new RegExp(`${prefix}${escaped}${suffix}`, 'iu');
  return pattern.test(normalizedText);
}

function checkMedia(doc: Document, lang: Language): AtsCheckItem {
  const count = doc.querySelectorAll('img, svg, canvas, picture, video').length;
  if (count === 0) {
    return {
      id: 'no-media',
      title: pick(lang, 'No blocking images or graphics', 'Sin imágenes ni gráficos bloqueantes'),
      category: 'structure',
      status: 'pass',
      impact: 0,
      message: pick(
        lang,
        'Document is 100% selectable vector text with zero graphical blockers.',
        'El documento es 100% texto vectorial seleccionable sin elementos gráficos bloqueantes.'
      ),
    };
  }

  return {
    id: 'no-media',
    title: pick(lang, 'Images, graphics, or SVGs detected', 'Imágenes, gráficos o SVG'),
    category: 'structure',
    status: 'error',
    impact: 18,
    message: pick(
      lang,
      `Detected ${count} media element(s) (<img>, <svg>, or <canvas>).`,
      `Se detectaron ${count} elemento(s) multimedia (<img>, <svg> o <canvas>).`
    ),
    suggestion: pick(
      lang,
      'Remove logos, signature images, or SVG icons from your ATS cover letter.',
      'Elimina logos, firmas en imagen o iconos SVG de tu carta de presentación ATS.'
    ),
  };
}

function checkTables(doc: Document, lang: Language): AtsCheckItem {
  const tableCount = doc.querySelectorAll('table').length;
  const nestedCount = doc.querySelectorAll('table table').length;
  const spanCount = doc.querySelectorAll('td[colspan], th[colspan], td[rowspan], th[rowspan]').length;

  if (nestedCount > 0 || spanCount > 0) {
    return {
      id: 'tables',
      title: pick(lang, 'Nested tables or merged cells', 'Tablas anidadas o celdas combinadas'),
      category: 'structure',
      status: 'error',
      impact: 16,
      message: pick(
        lang,
        `Detected ${nestedCount} nested table(s) and ${spanCount} colspan/rowspan attribute(s).`,
        `Detectadas ${nestedCount} tabla(s) anidada(s) y ${spanCount} atributo(s) colspan/rowspan.`
      ),
      suggestion: pick(
        lang,
        'Avoid layout tables in cover letters; use clean <section> and <p> blocks.',
        'Evita tablas de maquetación en cartas de presentación; usa bloques <section> y <p>.'
      ),
    };
  }

  if (tableCount > 1) {
    return {
      id: 'tables',
      title: pick(lang, 'Multiple tables in cover letter', 'Múltiples tablas en la carta'),
      category: 'structure',
      status: 'warning',
      impact: 6,
      message: pick(
        lang,
        `Detected ${tableCount} tables. Cover letters should use linear paragraphs rather than table grids.`,
        `Se detectaron ${tableCount} tablas. Las cartas de presentación deben usar párrafos lineales en lugar de tablas.`
      ),
      suggestion: pick(
        lang,
        'Replace layout tables with standard vertical paragraphs.',
        'Reemplaza las tablas de maquetación por párrafos verticales estándar.'
      ),
    };
  }

  return {
    id: 'tables',
    title: pick(lang, 'ATS-compatible linear structure', 'Estructura lineal compatible con ATS'),
    category: 'structure',
    status: 'pass',
    impact: 0,
    message: pick(
      lang,
      'Clean linear document flow without problematic table layouts.',
      'Flujo lineal limpio sin tablas problemáticas.'
    ),
  };
}

function checkLayoutCss(cssText: string, lang: Language): AtsCheckItem {
  const issues = RISKY_LAYOUT_RULES.filter((r) => r.pattern.test(cssText)).map((r) => r.label);

  if (issues.length > 0) {
    return {
      id: 'layout-columns',
      title: pick(
        lang,
        'Conflicting multi-column or positioned layout',
        'Diseño multi-columna o posicionamiento conflictivo'
      ),
      category: 'structure',
      status: 'error',
      impact: 15,
      message: pick(
        lang,
        `Detected risky CSS layout rules for ATS reading order: ${issues.join(', ')}.`,
        `Se detectaron reglas CSS riesgosas para el orden de lectura ATS: ${issues.join(', ')}.`
      ),
      suggestion: pick(
        lang,
        'Use a single-column vertical flow without CSS grid, columns, floats, or absolute positioning.',
        'Usa flujo vertical de una sola columna sin CSS grid, columnas, floats ni posicionamiento absoluto.'
      ),
    };
  }

  if (/display\s*:\s*(inline-)?flex/i.test(cssText)) {
    return {
      id: 'layout-columns',
      title: pick(lang, 'Flexbox layout detected', 'Uso de Flexbox detectado'),
      category: 'structure',
      status: 'warning',
      impact: 5,
      message: pick(
        lang,
        'Detected display: flex. Some legacy PDF parsers may reorder flex items.',
        'Se detectó display: flex. Algunos parsers PDF antiguos pueden alterar el orden de lectura.'
      ),
      suggestion: pick(
        lang,
        'Prefer standard block flow (<p>, <section>, <div>) for predictable ATS extraction.',
        'Prefiere flujo de bloques estándar (<p>, <section>, <div>) para una extracción ATS predecible.'
      ),
    };
  }

  return {
    id: 'layout-columns',
    title: pick(lang, 'Single-column linear flow', 'Flujo lineal de una sola columna'),
    category: 'structure',
    status: 'pass',
    impact: 0,
    message: pick(
      lang,
      'Strictly top-to-bottom reading order, 100% predictable for airline ATS portals.',
      'Lectura estrictamente lineal de arriba a abajo, 100% predecible para portales ATS de aerolíneas.'
    ),
  };
}

function checkFonts(cssText: string, lang: Language): AtsCheckItem {
  const unsafeFonts = new Set<string>();
  for (const match of cssText.matchAll(/font-family\s*:\s*([^;}\n]+)/gi)) {
    const rawPrimary = match[1].split(',')[0]?.replace(/['"]/g, '').trim() ?? '';
    if (rawPrimary && !SAFE_ATS_FONTS.has(rawPrimary.toLowerCase())) {
      unsafeFonts.add(rawPrimary);
    }
  }

  if (unsafeFonts.size === 0) {
    return {
      id: 'fonts',
      title: pick(lang, 'Standard ATS-safe typography', 'Tipografía estándar ATS'),
      category: 'formatting',
      status: 'pass',
      impact: 0,
      message: pick(
        lang,
        'Uses clean, universally supported fonts with reliable Unicode text extraction.',
        'Se utilizan fuentes seguras y universales con codificación Unicode limpia.'
      ),
    };
  }

  return {
    id: 'fonts',
    title: pick(lang, 'Non-standard fonts detected', 'Fuentes no estándar detectadas'),
    category: 'formatting',
    status: 'warning',
    impact: 6,
    message: pick(
      lang,
      `Custom font(s) found: ${Array.from(unsafeFonts).join(', ')}.`,
      `Fuente(s) personalizadas encontradas: ${Array.from(unsafeFonts).join(', ')}.`
    ),
    suggestion: pick(
      lang,
      'Use ATS-safe fonts such as Arial, Calibri, Helvetica, Georgia, or Times New Roman.',
      'Usa fuentes estándar seguras para ATS como Arial, Calibri, Helvetica, Georgia o Times New Roman.'
    ),
  };
}

function checkCssTraps(doc: Document, cssText: string, lang: Language): AtsCheckItem {
  const reasons: string[] = [];
  if (/::?(before|after)[^{]*\{[^}]*content\s*:\s*["'][^"']+["']/i.test(cssText)) {
    reasons.push(pick(lang, 'text generated via CSS ::before/::after', 'texto generado vía CSS ::before/::after'));
  }
  if (doc.querySelectorAll('header, footer').length > 0) {
    reasons.push(pick(lang, '<header> or <footer> tags', 'etiquetas <header> o <footer>'));
  }

  if (reasons.length === 0) {
    return {
      id: 'css-traps',
      title: pick(lang, 'No hidden CSS text or <header>/<footer> traps', 'Sin texto oculto en CSS ni <header>/<footer>'),
      category: 'formatting',
      status: 'pass',
      impact: 0,
      message: pick(
        lang,
        'All essential content lives directly inside the main semantic DOM body.',
        'Todo el contenido relevante vive directamente en el cuerpo semántico del DOM.'
      ),
    };
  }

  return {
    id: 'css-traps',
    title: pick(lang, 'Elements some ATS parsers ignore', 'Elementos que algunos ATS ignoran'),
    category: 'formatting',
    status: 'warning',
    impact: 6,
    message: pick(lang, `Detected: ${reasons.join(' and ')}.`, `Detectado: ${reasons.join(' y ')}.`),
    suggestion: pick(
      lang,
      'Use <div class="letter-top"> and real DOM text instead of <header>/<footer> or CSS content:.',
      'Usa <div class="letter-top"> y texto real en el HTML en lugar de <header>/<footer> o CSS content:.'
    ),
  };
}

function checkSpecialChars(extractedText: string, lang: Language): AtsCheckItem {
  const hasEmojiOrPua = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uE000-\uF8FF]/u.test(extractedText);
  if (!hasEmojiOrPua) {
    return {
      id: 'special-chars',
      title: pick(lang, 'Clean UTF-8 characters (no emojis/icon glyphs)', 'Caracteres limpios sin emojis ni glifos corruptos'),
      category: 'formatting',
      status: 'pass',
      impact: 0,
      message: pick(lang, 'Clean text compatible with any UTF-8 ATS parser.', 'Texto limpio compatible con cualquier parser UTF-8.'),
    };
  }

  return {
    id: 'special-chars',
    title: pick(lang, 'Emojis or icon font glyphs detected', 'Emojis o iconos Unicode detectados'),
    category: 'formatting',
    status: 'warning',
    impact: 7,
    message: pick(
      lang,
      'Found emojis or private-use icon font symbols in extracted text.',
      'Se encontraron emojis o símbolos de fuentes de iconos en el texto.'
    ),
    suggestion: pick(
      lang,
      'Remove emojis and icon glyphs; use plain text and standard separators ("|", "·").',
      'Elimina emojis y glifos de iconos; usa texto plano y separadores estándar ("|", "·").'
    ),
  };
}

function checkHeadings(doc: Document, lang: Language): AtsCheckItem {
  const h1Count = doc.querySelectorAll('h1').length;
  const h2Count = doc.querySelectorAll('h2').length;

  if (h1Count === 1) {
    return {
      id: 'headings',
      title: pick(lang, 'Proper cover letter heading (<h1>)', 'Encabezado principal correcto (<h1>)'),
      category: 'structure',
      status: 'pass',
      impact: 0,
      message: pick(
        lang,
        `1 primary <h1> heading${h2Count > 0 ? ` and ${h2Count} <h2> subheading(s)` : ''}.`,
        `1 encabezado principal <h1>${h2Count > 0 ? ` y ${h2Count} subtítulo(s) <h2>` : ''}.`
      ),
    };
  }

  return {
    id: 'headings',
    title: pick(lang, 'Missing or duplicate main heading (<h1>)', 'Encabezado principal (<h1>) ausente o duplicado'),
    category: 'structure',
    status: h1Count === 0 ? 'error' : 'warning',
    impact: h1Count === 0 ? 10 : 5,
    message: pick(
      lang,
      `Found ${h1Count} <h1> tag(s). Cover letters should have exactly one <h1> for your name.`,
      `Se encontraron ${h1Count} etiqueta(s) <h1>. La carta debe tener exactamente un <h1> para tu nombre.`
    ),
    suggestion: pick(
      lang,
      'Use exactly one <h1> for the applicant full name at the top of the letter.',
      'Usa exactamente un <h1> para el nombre completo del candidato al inicio de la carta.'
    ),
  };
}

function checkContact(extractedText: string, lang: Language): AtsCheckItem {
  const missing: string[] = [];
  if (!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(extractedText)) {
    missing.push('email');
  }
  if (!hasPhoneNumber(extractedText)) {
    missing.push(pick(lang, 'phone number', 'teléfono'));
  }

  if (missing.length === 0) {
    return {
      id: 'contact',
      title: pick(lang, 'Parseable contact details (Email & Phone)', 'Contacto parseable (Email y Teléfono)'),
      category: 'aviation',
      status: 'pass',
      impact: 0,
      message: pick(
        lang,
        'ATS can accurately extract your email address and phone number.',
        'El ATS puede extraer correctamente tu correo electrónico y número telefónico.'
      ),
    };
  }

  const joined = missing.join(pick(lang, ' and ', ' y '));
  return {
    id: 'contact',
    title: pick(lang, 'Incomplete contact details', 'Datos de contacto incompletos'),
    category: 'aviation',
    status: 'error',
    impact: 12,
    message: pick(
      lang,
      `Could not detect ${joined} in extracted plain text.`,
      `No se detectó ${joined} en el texto extraído.`
    ),
    suggestion: pick(
      lang,
      'Include a professional email address and phone number with international prefix in the header.',
      'Incluye correo electrónico profesional y teléfono con prefijo internacional en la cabecera.'
    ),
  };
}

function checkLetterStructure(doc: Document, extractedText: string, lang: Language): AtsCheckItem {
  const hasSalutationDom = Boolean(doc.querySelector('.salutation')?.textContent?.trim());
  const hasSignOffDom =
    Boolean(doc.querySelector('.sign-off')?.textContent?.trim()) &&
    Boolean(doc.querySelector('.signature-name')?.textContent?.trim());

  const hasSalutation = hasSalutationDom || SALUTATION_PATTERN.test(extractedText);
  const hasSignOff = hasSignOffDom || SIGN_OFF_PATTERN.test(extractedText);

  if (hasSalutation && hasSignOff) {
    return {
      id: 'letter-structure',
      title: pick(lang, 'Complete letter salutation & sign-off', 'Saludo y despedida de carta completos'),
      category: 'structure',
      status: 'pass',
      impact: 0,
      message: pick(
        lang,
        'Detected clear opening salutation and formal closing signature.',
        'Se detectó saludo inicial claro y despedida formal con firma.'
      ),
    };
  }

  const missingParts: string[] = [];
  if (!hasSalutation) missingParts.push(pick(lang, 'salutation', 'saludo inicial'));
  if (!hasSignOff) missingParts.push(pick(lang, 'formal sign-off', 'despedida formal'));

  return {
    id: 'letter-structure',
    title: pick(lang, 'Incomplete cover letter structure', 'Estructura de carta incompleta'),
    category: 'structure',
    status: 'warning',
    impact: 6,
    message: pick(
      lang,
      `Missing ${missingParts.join(' and ')} in the cover letter.`,
      `Falta ${missingParts.join(' y ')} en la carta de presentación.`
    ),
    suggestion: pick(
      lang,
      'Include a formal greeting (e.g. "Dear Flight Crew Recruitment Team,") and a closing sign-off ("Sincerely," + your name).',
      'Incluye un saludo formal (ej. "Estimado equipo de selección:") y una despedida ("Atentamente," + tu nombre).'
    ),
  };
}

function checkWordLength(wordCount: number, lang: Language): AtsCheckItem {
  if (wordCount < 140) {
    return {
      id: 'length',
      title: pick(lang, 'Cover letter is too brief', 'Carta de presentación demasiado breve'),
      category: 'aviation',
      status: 'warning',
      impact: 8,
      message: pick(
        lang,
        `Only ${wordCount} words extracted. Airline cover letters are strongest between 140 and 480 words.`,
        `Solo se extrajeron ${wordCount} palabras. Una carta sólida suele tener entre 140 y 480 palabras.`
      ),
      suggestion: pick(
        lang,
        'Expand on your flight hours, license/type rating readiness, and CRM/SOP alignment.',
        'Amplía tus horas de vuelo, habilitaciones y alineación con CRM/SOP de la aerolínea.'
      ),
    };
  }

  if (wordCount > 480) {
    return {
      id: 'length',
      title: pick(lang, 'Cover letter exceeds 1-page target', 'La carta supera la extensión ideal de 1 página'),
      category: 'aviation',
      status: 'warning',
      impact: 5,
      message: pick(
        lang,
        `${wordCount} words detected. Keep cover letters concise (140–480 words) so they fit cleanly on 1 page.`,
        `${wordCount} palabras detectadas. Mantén la carta concisa (140–480 palabras) para que quepa en 1 página.`
      ),
      suggestion: pick(
        lang,
        'Trim repetitive phrasing and keep the letter focused on 2–3 high-impact paragraphs.',
        'Reduce frases repetitivas y enfoca la carta en 2–3 párrafos de alto impacto.'
      ),
    };
  }

  return {
    id: 'length',
    title: pick(lang, 'Optimal 1-page cover letter length', 'Extensión óptima de 1 página'),
    category: 'aviation',
    status: 'pass',
    impact: 0,
    message: pick(
      lang,
      `${wordCount} words extracted — ideal concise 1-page range (140–480 words).`,
      `${wordCount} palabras extraídas — rango ideal y conciso de 1 página (140–480 palabras).`
    ),
  };
}

function checkPilotIdentity(extractedText: string, pilotData: PilotCVData, lang: Language): AtsCheckItem {
  const fullName = pilotData.personal.fullName.trim();
  if (!fullName || extractedText.toLowerCase().includes(fullName.toLowerCase())) {
    return {
      id: 'pilot-identity',
      title: pick(lang, 'Applicant identity matches pilot profile', 'Identidad del candidato consistente'),
      category: 'aviation',
      status: 'pass',
      impact: 0,
      message: pick(
        lang,
        'Candidate name in the cover letter matches the active pilot profile.',
        'El nombre del candidato en la carta coincide con el perfil de piloto activo.'
      ),
    };
  }

  return {
    id: 'pilot-identity',
    title: pick(lang, 'Applicant name mismatch', 'El nombre del candidato no coincide'),
    category: 'aviation',
    status: 'warning',
    impact: 5,
    message: pick(
      lang,
      `Active profile name "${fullName}" was not found in the cover letter text.`,
      `El nombre del perfil activo "${fullName}" no aparece en el texto de la carta.`
    ),
    suggestion: pick(
      lang,
      'Ensure the header <h1> and signature match your active pilot profile name.',
      'Asegúrate de que el <h1> de cabecera y la firma coincidan con tu perfil activo.'
    ),
  };
}

function checkTargetKeywords(
  extractedText: string,
  targetKeywordsRaw: string,
  lang: Language
): { check: AtsCheckItem; detectedKeywords: string[]; missingKeywords: string[] } {
  const keywords = parseTargetKeywords(targetKeywordsRaw);
  const detectedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of keywords) {
    if (keywordMatchesText(kw, extractedText)) {
      detectedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  if (keywords.length === 0) {
    return {
      detectedKeywords,
      missingKeywords,
      check: {
        id: 'target-keywords',
        title: pick(lang, 'No target keywords configured', 'Sin palabras clave objetivo configuradas'),
        category: 'aviation',
        status: 'pass',
        impact: 0,
        message: pick(
          lang,
          'Add target airline keywords (e.g. A320, ATPL, CRM) to check job-posting alignment.',
          'Añade palabras clave de la oferta (ej. A320, ATPL, CRM) para medir la alineación.'
        ),
      },
    };
  }

  if (missingKeywords.length === 0) {
    return {
      detectedKeywords,
      missingKeywords,
      check: {
        id: 'target-keywords',
        title: pick(
          lang,
          `All target keywords matched (${detectedKeywords.length}/${keywords.length})`,
          `Todas las palabras clave detectadas (${detectedKeywords.length}/${keywords.length})`
        ),
        category: 'aviation',
        status: 'pass',
        impact: 0,
        message: pick(
          lang,
          `Detected all target keywords: ${detectedKeywords.join(', ')}.`,
          `Todas las palabras clave objetivo detectadas: ${detectedKeywords.join(', ')}.`
        ),
      },
    };
  }

  const missingRatio = missingKeywords.length / keywords.length;
  if (missingKeywords.length >= 3 || missingRatio >= 0.6) {
    return {
      detectedKeywords,
      missingKeywords,
      check: {
        id: 'target-keywords',
        title: pick(lang, 'Low target keyword alignment', 'Baja alineación de palabras clave'),
        category: 'aviation',
        status: 'error',
        impact: 14,
        message: pick(
          lang,
          `Missing ${missingKeywords.length} of ${keywords.length} target keywords: ${missingKeywords.join(', ')}.`,
          `Faltan ${missingKeywords.length} de ${keywords.length} palabras clave objetivo: ${missingKeywords.join(', ')}.`
        ),
        suggestion: pick(
          lang,
          'Weave the missing aircraft, license, and operational keywords naturally into your opening and body paragraphs.',
          'Integra de forma natural las palabras clave de flota, licencia y operación en la introducción y cuerpo.'
        ),
      },
    };
  }

  return {
    detectedKeywords,
    missingKeywords,
    check: {
      id: 'target-keywords',
      title: pick(lang, 'Partial target keyword alignment', 'Alineación parcial de palabras clave'),
      category: 'aviation',
      status: 'warning',
      impact: missingKeywords.length * 4,
      message: pick(
        lang,
        `Missing ${missingKeywords.length} target keyword(s): ${missingKeywords.join(', ')}.`,
        `Falta(n) ${missingKeywords.length} palabra(s) clave objetivo: ${missingKeywords.join(', ')}.`
      ),
      suggestion: pick(
        lang,
        'Include the remaining target keywords in your cover letter body for stronger ATS ranking.',
        'Incluye las palabras clave restantes en el cuerpo de la carta para mejorar la puntuación ATS.'
      ),
    },
  };
}

function classifyGrade(
  score: number,
  errorCount: number,
  warningCount: number,
  lang: Language
): { grade: AtsReport['grade']; gradeLabel: string } {
  if (score < 60 || errorCount >= 2) {
    return {
      grade: 'critical',
      gradeLabel: pick(lang, 'High ATS Rejection Risk', 'Riesgo alto de rechazo ATS'),
    };
  }
  if (score < 80 || errorCount === 1) {
    return {
      grade: 'needs-work',
      gradeLabel: pick(lang, 'Needs ATS Adjustments', 'Requiere ajustes ATS'),
    };
  }
  if (score < 94 || warningCount > 0) {
    return {
      grade: 'good',
      gradeLabel: pick(lang, 'Very Good · Minor Polish', 'Muy bueno · Mejoras menores'),
    };
  }
  return {
    grade: 'excellent',
    gradeLabel: pick(lang, 'Excellent · ATS Ready', 'Excelente · Listo para ATS'),
  };
}

export function analyzeCoverLetterForAts(
  html: string,
  pilotData: PilotCVData,
  targetKeywords: string,
  lang: Language = 'en'
): AtsReport {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const cssText = collectCssText(doc);
  const extractedText = extractAtsPlainText(doc);

  const wordCount = extractedText.split(/\s+/).filter(Boolean).length;
  const charCount = extractedText.length;

  const keywordResult = checkTargetKeywords(extractedText, targetKeywords, lang);

  const checks: AtsCheckItem[] = [
    checkMedia(doc, lang),
    checkTables(doc, lang),
    checkLayoutCss(cssText, lang),
    checkFonts(cssText, lang),
    checkCssTraps(doc, cssText, lang),
    checkSpecialChars(extractedText, lang),
    checkHeadings(doc, lang),
    checkContact(extractedText, lang),
    checkLetterStructure(doc, extractedText, lang),
    checkWordLength(wordCount, lang),
    checkPilotIdentity(extractedText, pilotData, lang),
    keywordResult.check,
  ];

  const totalPenalty = checks.reduce((sum, item) => sum + item.impact, 0);
  const score = Math.max(0, Math.min(100, 100 - totalPenalty));
  const errorCount = checks.filter((c) => c.status === 'error').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;
  const passCount = checks.filter((c) => c.status === 'pass').length;
  const { grade, gradeLabel } = classifyGrade(score, errorCount, warningCount, lang);

  return {
    score,
    grade,
    gradeLabel,
    checks,
    extractedText,
    wordCount,
    charCount,
    detectedKeywords: keywordResult.detectedKeywords,
    missingKeywords: keywordResult.missingKeywords,
    errorCount,
    warningCount,
    passCount,
  };
}
