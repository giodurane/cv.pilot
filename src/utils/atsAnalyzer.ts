import type { AtsCheckItem, AtsReport, Language } from '../types/pilot';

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

const AVIATION_KEYWORDS: Array<{ label: Record<Language, string>; pattern: RegExp }> = [
  {
    label: {
      es: 'Licencia EASA (ATPL / CPL / MPL)',
      en: 'EASA License (ATPL / CPL / MPL)',
    },
    pattern: /\b(atpl|cpl|mpl|ppl|frozen\s*atpl)\b/i,
  },
  {
    label: {
      es: 'Autoridad Aeronáutica EASA / OACI',
      en: 'EASA / National Aviation Authority',
    },
    pattern: /\b(easa|icao|oaci|aesa|dgac|lba|iaa|enac|foca|caa|austro\s*control|transportstyrelsen|luftfartstilsynet)\b/i,
  },
  {
    label: {
      es: 'Horas de vuelo (TT / PIC / SIC / FI)',
      en: 'Flight Hours (TT / PIC / SIC / FI)',
    },
    pattern:
      /\b(total\s*time|tt\b|horas\s*totales|horas\s*de\s*vuelo|flight\s*hours|flight\s*time|\bpic\b|\bsic\b|\bpicus\b|\bfi\b)/i,
  },
  {
    label: {
      es: 'Certificado Médico Clase 1',
      en: 'Class 1 Medical Certificate',
    },
    pattern: /\b(clase\s*1|class\s*1|medical|m[eé]dico)\b/i,
  },
  {
    label: {
      es: 'Competencia Lingüística OACI / ICAO',
      en: 'ICAO Language Level (4–6)',
    },
    pattern:
      /\b(icao\s*(english\s*)?level|oaci\s*nivel|nivel\s*[456]|level\s*[456]|english\s*proficient|competencia\s*ling[uü][ií]stica)\b/i,
  },
  {
    label: {
      es: 'Habilitaciones (Type Rating / IR / ME / PBN)',
      en: 'Ratings (Type Rating / IR / ME / PBN)',
    },
    pattern:
      /\b(type\s*rating|habilitaci[oó]n|ir\(a\)|me-ir|multi-engine|multi-pilot|mpa|pbn|lvo|tri|tre|sfi|fi\(a\)|cri|a320|b737|a330|a350|b777|b787|atr|crj|e175|e190|g650|global\s*\d+|challenger|citation|falcon|phenom)\b/i,
  },
  {
    label: {
      es: 'Seguridad y CRM / TEM / SOP / UPRT',
      en: 'Safety & CRM / TEM / SOP / UPRT',
    },
    pattern:
      /\b(crm|tem|sop|uprt|mcc|joc|sept|dgr|dangerous\s*goods|part-oro|part-cat|part\s*121|lpc|opc)\b/i,
  },
];

const IGNORED_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'SVG',
  'CANVAS',
  'IMG',
  'IFRAME',
  'HEAD',
  'TEMPLATE',
  'VIDEO',
  'AUDIO',
  'OBJECT',
  'EMBED',
]);
const SPACED_SECTION_TAGS = new Set(['H1', 'H2', 'SECTION', 'TABLE']);

const BLOCK_TAGS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'BLOCKQUOTE',
  'DD',
  'DIV',
  'DL',
  'DT',
  'FIGCAPTION',
  'FIGURE',
  'FOOTER',
  'FORM',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HEADER',
  'HR',
  'LI',
  'MAIN',
  'NAV',
  'OL',
  'P',
  'PRE',
  'SECTION',
  'TABLE',
  'TR',
  'UL',
]);

function pick(lang: Language, enText: string, esText: string): string {
  return lang === 'en' ? enText : esText;
}

/**
 * Extracts text strictly in DOM reading order as an ATS parser does
 * (ignoring CSS visual layout, images, scripts, styles, and pseudo-elements).
 */
export function extractAtsPlainText(doc: Document): string {
  const root = doc.body ?? doc.documentElement;
  if (!root) return '';

  const lines: string[] = [];
  let currentLine = '';

  const flushLine = () => {
    const cleaned = currentLine.replace(/\s+/g, ' ').trim();
    if (cleaned) lines.push(cleaned);
    currentLine = '';
  };

  const appendText = (raw: string) => {
    const trimmed = raw.replace(/\s+/g, ' ').trim();
    if (!trimmed) return;
    currentLine += (currentLine && !currentLine.endsWith(' ') ? ' ' : '') + trimmed;
  };

  const collectCellText = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent ?? '';
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const childEl = node as Element;
    const childTag = childEl.tagName.toUpperCase();
    if (IGNORED_TAGS.has(childTag)) return '';
    if (childTag === 'BR') return ' ';
    return Array.from(childEl.childNodes).map(collectCellText).join('');
  };

  const appendCell = (el: Element) => {
    const cellText = collectCellText(el).replace(/\s+/g, ' ').trim();
    if (cellText) currentLine += (currentLine ? ' | ' : '') + cellText;
  };

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      appendText(node.textContent ?? '');
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as Element;
    const tag = el.tagName.toUpperCase();

    if (IGNORED_TAGS.has(tag)) return;
    if (tag === 'BR') {
      flushLine();
      return;
    }
    if (tag === 'TD' || tag === 'TH') {
      appendCell(el);
      return;
    }

    const isBlock = BLOCK_TAGS.has(tag);
    if (isBlock) flushLine();
    if (tag === 'LI') currentLine = '- ';

    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }

    if (isBlock) {
      if (tag === 'LI' && currentLine.trim() === '-') {
        currentLine = '';
      }
      flushLine();
      if (SPACED_SECTION_TAGS.has(tag) && lines.length > 0 && lines[lines.length - 1] !== '') {
        lines.push('');
      }
    }
  };

  walk(root);
  flushLine();

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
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
        'Document is 100% selectable vector text with zero problematic graphical elements.',
        'El documento es 100% texto vectorial seleccionable sin elementos gráficos problemáticos.'
      ),
    };
  }

  const candidatePhotoCount = doc.querySelectorAll('img.cv-photo').length;
  if (count === 1 && candidatePhotoCount === 1) {
    return {
      id: 'no-media',
      title: pick(lang, 'Candidate photo included', 'Foto de candidato incluida'),
      category: 'structure',
      status: 'warning',
      impact: 5,
      message: pick(
        lang,
        'A passport-style candidate photo is included in the CV header.',
        'Se ha incluido una fotografía tipo carnet en la cabecera del CV.'
      ),
      suggestion: pick(
        lang,
        'Recommended for European or Middle East carriers that request a headshot. Toggle off "Show photo in CV" when applying through strict US/UK ATS portals.',
        'Recomendado para aerolíneas europeas o de Oriente Medio que solicitan fotografía. Desactiva "Mostrar foto en el CV" en portales ATS estrictos (EE. UU./UK).'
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
      'Remove photos, SVG icons, graphical progress bars, or logos. ATS parsers cannot read text inside graphics and many international carriers reject CVs with photos.',
      'Elimina fotos, iconos SVG, barras de progreso gráficas o logos. Los sistemas ATS no leen texto dentro de gráficos y muchos filtros internacionales descartan CVs con foto.'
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
        'Avoid nested tables or merged cells. Use only flat 1-level tables for flight hours matrices, or clean <ul> lists.',
        'Evita tablas anidadas o celdas combinadas. Usa únicamente tablas planas de 1 nivel para matrices de horas de vuelo, o listas <ul> simples.'
      ),
    };
  }

  if (tableCount > 3) {
    return {
      id: 'tables',
      title: pick(lang, 'High number of tables', 'Uso elevado de tablas'),
      category: 'structure',
      status: 'warning',
      impact: 6,
      message: pick(
        lang,
        `There are ${tableCount} tables in the CV. Legacy ATS systems may scramble text when layouts rely heavily on tables.`,
        `Hay ${tableCount} tablas en el CV. Los ATS antiguos pueden desordenar texto cuando se maqueta con demasiadas tablas.`
      ),
      suggestion: pick(
        lang,
        'Reserve tables strictly for flight hours summaries and use <ul> lists for licenses and experience.',
        'Reserva las tablas exclusivamente para el resumen de horas de vuelo y usa listas <ul> para licencias y experiencia.'
      ),
    };
  }

  return {
    id: 'tables',
    title: pick(lang, 'ATS-compatible table structure', 'Estructura de tablas compatible'),
    category: 'structure',
    status: 'pass',
    impact: 0,
    message:
      tableCount === 0
        ? pick(lang, 'Pure linear document flow with no tables.', 'Flujo lineal puro sin tablas.')
        : pick(
            lang,
            `${tableCount} simple 1-level table(s) with no merged cells (ideal for flight hours).`,
            `${tableCount} tabla(s) simple(s) de 1 nivel sin celdas combinadas (ideal para horas de vuelo).`
          ),
  };
}

const RISKY_LAYOUT_RULES: Array<{ label: string; pattern: RegExp }> = [
  { label: 'display: grid', pattern: /display\s*:\s*(inline-)?grid/i },
  { label: 'column-count', pattern: /column-count\s*:|\bcolumns\s*:/i },
  { label: 'float', pattern: /float\s*:\s*(left|right)/i },
  { label: 'position: absolute/fixed', pattern: /position\s*:\s*(absolute|fixed)/i },
];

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
        'Use a single-column vertical flow. Multi-column, float, or grid layouts often mix columns together during PDF text extraction.',
        'Usa una sola columna con flujo vertical normal. Los layouts multi-columna o con float/grid suelen mezclar columnas al extraerse a texto plano.'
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
        'Detected display: flex. Usually fine for short rows, though some PDF parsers may alter visual order.',
        'Se detectó display: flex. Puede funcionar en filas cortas, pero puede alterar el orden visual en algunos PDF parsers.'
      ),
      suggestion: pick(
        lang,
        'Check the "ATS Plain Text" tab to confirm reading order is intact.',
        'Verifica la pestaña "Así lo lee un ATS" para confirmar que el orden de lectura es correcto.'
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
      'Strictly top-to-bottom reading order, 100% predictable for Workday, Taleo, and Greenhouse.',
      'Lectura estrictamente lineal de arriba a abajo, 100% predecible para Workday, Taleo y Greenhouse.'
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
      'Use ATS-safe system fonts like Arial, Calibri, Helvetica, Georgia, or Times New Roman to avoid glyph encoding issues in PDFs.',
      'Usa fuentes estándar seguras para ATS como Arial, Calibri, Helvetica, Georgia o Times New Roman para evitar errores de codificación de glifos en el PDF.'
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
      'Avoid placing contact info inside <header>/<footer> or CSS content:; use <div class="cv-top"> and real DOM text.',
      'Evita poner datos de contacto dentro de <header>/<footer> o texto en CSS content:; usa <div class="cv-top"> y texto real en el HTML.'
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
      'Replace emojis (✈️, 📞, 📧) with plain labels ("Email:", "Phone:") or standard separators ("|", "·").',
      'Reemplaza emojis (✈️, 📞, 📧) por texto claro ("Email:", "Tel:") o separadores estándar ("|", "·").'
    ),
  };
}

function checkHeadings(doc: Document, lang: Language): AtsCheckItem {
  const h1Count = doc.querySelectorAll('h1').length;
  const h2Count = doc.querySelectorAll('h2').length;

  if (h1Count === 1 && h2Count >= 2) {
    return {
      id: 'headings',
      title: pick(lang, 'Proper semantic headings (<h1> + <h2>)', 'Jerarquía semántica correcta (<h1> + <h2>)'),
      category: 'structure',
      status: 'pass',
      impact: 0,
      message: pick(
        lang,
        `1 primary <h1> heading and ${h2Count} structured <h2> sections.`,
        `1 encabezado principal <h1> y ${h2Count} secciones estructuradas con <h2>.`
      ),
    };
  }

  return {
    id: 'headings',
    title: pick(lang, 'Semantic heading hierarchy', 'Jerarquía semántica de encabezados'),
    category: 'structure',
    status: h1Count === 0 ? 'error' : 'warning',
    impact: h1Count === 0 ? 10 : 5,
    message: pick(
      lang,
      `Found ${h1Count} <h1> tag(s) and ${h2Count} <h2> section heading(s).`,
      `Encontrados ${h1Count} etiqueta(s) <h1> y ${h2Count} secciones <h2>.`
    ),
    suggestion: pick(
      lang,
      'Use exactly one <h1> for your full name and clear <h2> tags for each resume section.',
      'Usa exactamente un <h1> para tu nombre completo y etiquetas <h2> claras para cada sección del CV.'
    ),
  };
}

export function hasPhoneNumber(text: string): boolean {
  const candidates = text.match(/(?:\+?\d[\d\s().-]{7,}\d)/g);
  if (!candidates) return false;
  return candidates.some((candidate) => {
    const trimmed = candidate.trim();
    if (/^\d{4}\s*[-–—]\s*\d{4}$/.test(trimmed)) return false;
    if (/^\d{4}[-/]\d{2}[-/]\d{2}$/.test(trimmed) || /^\d{2}[-/]\d{2}[-/]\d{4}$/.test(trimmed)) {
      return false;
    }
    const digitCount = trimmed.replace(/\D/g, '').length;
    return digitCount >= 7 && digitCount <= 15;
  });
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
      'Include a professional email address and phone number with international prefix (+34, +1, etc.) in plain text.',
      'Incluye correo electrónico profesional y teléfono con prefijo internacional (+34, +1, etc.) en texto plano.'
    ),
  };
}

function matchAviationKeywords(extractedText: string, lang: Language) {
  const detectedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of AVIATION_KEYWORDS) {
    if (kw.pattern.test(extractedText)) {
      detectedKeywords.push(kw.label[lang]);
    } else {
      missingKeywords.push(kw.label[lang]);
    }
  }

  return { detectedKeywords, missingKeywords };
}

function checkAviationKeywords(missingKeywords: string[], lang: Language): AtsCheckItem {
  if (missingKeywords.length >= 3) {
    return {
      id: 'aviation-keywords',
      title: pick(lang, 'Missing essential pilot qualifications', 'Faltan datos aeronáuticos esenciales'),
      category: 'aviation',
      status: 'error',
      impact: 14,
      message: pick(
        lang,
        `Missing ${missingKeywords.length} key pilot categories: ${missingKeywords.slice(0, 3).join(', ')}.`,
        `Faltan ${missingKeywords.length} bloques clave de piloto: ${missingKeywords.slice(0, 3).join(', ')}.`
      ),
      suggestion: pick(
        lang,
        'Ensure you include EASA license (ATPL/CPL/fATPL), authority, flight hours (TT/PIC/SIC/FI), Class 1 Medical, and ICAO language level.',
        'Asegúrate de incluir licencia EASA (ATPL/CPL/fATPL), autoridad aeronáutica, horas de vuelo (TT/PIC/SIC/FI), certificado médico Clase 1 y nivel lingüístico OACI.'
      ),
    };
  }

  if (missingKeywords.length > 0) {
    return {
      id: 'aviation-keywords',
      title: pick(lang, 'Aviation checklist nearly complete', 'Checklist aeronáutico casi completo'),
      category: 'aviation',
      status: 'warning',
      impact: missingKeywords.length * 3,
      message: pick(
        lang,
        `Not explicitly detected: ${missingKeywords.join(', ')}.`,
        `No detectado explícitamente: ${missingKeywords.join(', ')}.`
      ),
      suggestion: pick(
        lang,
        'Adding these exact terms maximizes automated keyword matching on airline recruiting portals.',
        'Añade estos términos exactos para maximizar el emparejamiento automático en portales de aerolíneas.'
      ),
    };
  }

  return {
    id: 'aviation-keywords',
    title: pick(lang, 'Complete aviation coverage (7/7)', 'Cobertura aeronáutica completa (7/7)'),
    category: 'aviation',
    status: 'pass',
    impact: 0,
    message: pick(
      lang,
      'Licenses, authority, flight hours, Class 1 Medical, ICAO English, ratings, and CRM/SOP all detected.',
      'Licencias, autoridad, horas de vuelo, médico Clase 1, inglés OACI, habilitaciones y CRM/SOP detectados.'
    ),
  };
}

function checkWordLength(wordCount: number, lang: Language): AtsCheckItem {
  if (wordCount < 140) {
    return {
      id: 'length',
      title: pick(lang, 'Resume content is quite brief', 'Contenido demasiado breve'),
      category: 'aviation',
      status: 'warning',
      impact: 8,
      message: pick(
        lang,
        `Only ${wordCount} words extracted. May look incomplete to airline recruiters.`,
        `Solo se extrajeron ${wordCount} palabras. Puede parecer incompleto para reclutadores de aerolíneas.`
      ),
      suggestion: pick(
        lang,
        'Expand on fleet flight hours, operational experience, and ATO/MCC training.',
        'Amplía el detalle de horas por flota, experiencia operacional y formación ATO/MCC.'
      ),
    };
  }

  if (wordCount > 950) {
    return {
      id: 'length',
      title: pick(lang, 'High word count for a pilot CV', 'Extensión elevada para CV de piloto'),
      category: 'aviation',
      status: 'warning',
      impact: 5,
      message: pick(
        lang,
        `${wordCount} words detected. Commercial aviation standards favor 1 page (max 2 for senior Captains).`,
        `${wordCount} palabras detectadas. En aviación comercial se recomienda mantener el CV en 1 página (máx. 2 para comandantes senior).`
      ),
      suggestion: pick(
        lang,
        'Condense bullets into measurable operational achievements to keep impact within 1–2 pages.',
        'Sintetiza las viñetas a logros operacionales concretos para mantener impacto en 1–2 páginas.'
      ),
    };
  }

  return {
    id: 'length',
    title: pick(lang, 'Optimal length & density', 'Densidad y extensión óptimas'),
    category: 'aviation',
    status: 'pass',
    impact: 0,
    message: pick(
      lang,
      `${wordCount} words extracted — ideal range for quick recruiter review and ATS parsing.`,
      `${wordCount} palabras extraídas — rango ideal para lectura rápida de reclutadores y ATS.`
    ),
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

export function analyzeHtmlForAts(html: string, lang: Language = 'en'): AtsReport {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const cssText = collectCssText(doc);
  const extractedText = extractAtsPlainText(doc);

  const wordCount = extractedText.split(/\s+/).filter(Boolean).length;
  const charCount = extractedText.length;
  const { detectedKeywords, missingKeywords } = matchAviationKeywords(extractedText, lang);

  const checks: AtsCheckItem[] = [
    checkMedia(doc, lang),
    checkTables(doc, lang),
    checkLayoutCss(cssText, lang),
    checkFonts(cssText, lang),
    checkCssTraps(doc, cssText, lang),
    checkSpecialChars(extractedText, lang),
    checkHeadings(doc, lang),
    checkContact(extractedText, lang),
    checkAviationKeywords(missingKeywords, lang),
    checkWordLength(wordCount, lang),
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
    detectedKeywords,
    missingKeywords,
    errorCount,
    warningCount,
    passCount,
  };
}
