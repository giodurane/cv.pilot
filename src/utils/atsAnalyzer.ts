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
      es: 'Licencia (ATPL / CPL / ATP / MPL)',
      en: 'License (ATPL / CPL / ATP / MPL)',
    },
    pattern: /\b(atpl|cpl|mpl|atp|ppl|frozen\s*atpl)\b/i,
  },
  {
    label: {
      es: 'Autoridad (EASA / FAA / OACI / CAA)',
      en: 'Authority (EASA / FAA / ICAO / CAA)',
    },
    pattern: /\b(easa|faa|icao|oaci|aesa|caa|dgac)\b/i,
  },
  {
    label: {
      es: 'Horas de vuelo (TT / PIC / SIC / Horas)',
      en: 'Flight Hours (TT / PIC / SIC / Total)',
    },
    pattern:
      /\b(total\s*time|tt\b|horas\s*totales|horas\s*de\s*vuelo|flight\s*hours|flight\s*time|\bpic\b|\bsic\b|\bpicus\b)/i,
  },
  {
    label: {
      es: 'Certificado Médico (Clase 1 / First Class)',
      en: 'Medical Certificate (Class 1 / First Class)',
    },
    pattern: /\b(clase\s*1|class\s*1|first\s*class|medical|m[eé]dico)\b/i,
  },
  {
    label: {
      es: 'Nivel de Inglés OACI / ICAO',
      en: 'ICAO English Level (4–6)',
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
      /\b(type\s*rating|habilitaci[oó]n|ir\(a\)|me-ir|multi-engine|multi-pilot|mpa|pbn|lvo|a320|b737|a330|a350|b777|b787|atr|crj|e175|e190)\b/i,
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
    if (cleaned) {
      lines.push(cleaned);
    }
    currentLine = '';
  };

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? '').replace(/\s+/g, ' ');
      if (text.trim()) {
        currentLine += (currentLine && !currentLine.endsWith(' ') ? ' ' : '') + text.trim();
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    const tag = el.tagName.toUpperCase();

    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'CANVAS', 'IMG', 'IFRAME', 'HEAD'].includes(tag)) {
      return;
    }

    if (tag === 'BR') {
      flushLine();
      return;
    }

    if (tag === 'TD' || tag === 'TH') {
      const cellText = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (cellText) {
        currentLine += (currentLine ? ' | ' : '') + cellText;
      }
      return;
    }

    const isBlock = BLOCK_TAGS.has(tag);
    if (isBlock) {
      flushLine();
    }

    if (tag === 'LI') {
      currentLine = '- ';
    }

    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }

    if (isBlock) {
      flushLine();
      if (tag === 'H1' || tag === 'H2' || tag === 'SECTION' || tag === 'TABLE') {
        if (lines.length > 0 && lines[lines.length - 1] !== '') {
          lines.push('');
        }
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

export function analyzeHtmlForAts(html: string, lang: Language = 'en'): AtsReport {
  const en = lang === 'en';
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const cssText = collectCssText(doc);
  const extractedText = extractAtsPlainText(doc);

  const words = extractedText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const charCount = extractedText.length;

  const checks: AtsCheckItem[] = [];

  // 1. Images, SVG, Canvas
  const images = doc.querySelectorAll('img, svg, canvas, picture, video').length;
  if (images > 0) {
    checks.push({
      id: 'no-media',
      title: en ? 'Images, graphics, or SVGs detected' : 'Imágenes, gráficos o SVG',
      category: 'structure',
      status: 'error',
      impact: 18,
      message: en
        ? `Detected ${images} media element(s) (<img>, <svg>, or <canvas>).`
        : `Se detectaron ${images} elemento(s) multimedia (<img>, <svg> o <canvas>).`,
      suggestion: en
        ? 'Remove photos, SVG icons, graphical progress bars, or logos. ATS parsers cannot read text inside graphics and many international carriers reject CVs with photos.'
        : 'Elimina fotos, iconos SVG, barras de progreso gráficas o logos. Los sistemas ATS no leen texto dentro de gráficos y muchos filtros internacionales descartan CVs con foto.',
    });
  } else {
    checks.push({
      id: 'no-media',
      title: en ? 'No blocking images or graphics' : 'Sin imágenes ni gráficos bloqueantes',
      category: 'structure',
      status: 'pass',
      impact: 0,
      message: en
        ? 'Document is 100% selectable vector text with zero problematic graphical elements.'
        : 'El documento es 100% texto vectorial seleccionable sin elementos gráficos problemáticos.',
    });
  }

  // 2. Complex or nested tables
  const tables = Array.from(doc.querySelectorAll('table'));
  const nestedTables = doc.querySelectorAll('table table').length;
  const complexSpans = doc.querySelectorAll('td[colspan], th[colspan], td[rowspan], th[rowspan]').length;

  if (nestedTables > 0 || complexSpans > 0) {
    checks.push({
      id: 'tables',
      title: en ? 'Nested tables or merged cells' : 'Tablas anidadas o celdas combinadas',
      category: 'structure',
      status: 'error',
      impact: 16,
      message: en
        ? `Detected ${nestedTables} nested table(s) and ${complexSpans} colspan/rowspan attribute(s).`
        : `Detectadas ${nestedTables} tabla(s) anidada(s) y ${complexSpans} atributo(s) colspan/rowspan.`,
      suggestion: en
        ? 'Avoid nested tables or merged cells. Use only flat 1-level tables for flight hours matrices, or clean <ul> lists.'
        : 'Evita tablas anidadas o celdas combinadas. Usa únicamente tablas planas de 1 nivel para matrices de horas de vuelo, o listas <ul> simples.',
    });
  } else if (tables.length > 3) {
    checks.push({
      id: 'tables',
      title: en ? 'High number of tables' : 'Uso elevado de tablas',
      category: 'structure',
      status: 'warning',
      impact: 6,
      message: en
        ? `There are ${tables.length} tables in the CV. Legacy ATS systems may scramble text when layouts rely heavily on tables.`
        : `Hay ${tables.length} tablas en el CV. Los ATS antiguos pueden desordenar texto cuando se maqueta con demasiadas tablas.`,
      suggestion: en
        ? 'Reserve tables strictly for flight hours summaries and use <ul> lists for licenses and experience.'
        : 'Reserva las tablas exclusivamente para el resumen de horas de vuelo y usa listas <ul> para licencias y experiencia.',
    });
  } else {
    checks.push({
      id: 'tables',
      title: en ? 'ATS-compatible table structure' : 'Estructura de tablas compatible',
      category: 'structure',
      status: 'pass',
      impact: 0,
      message:
        tables.length === 0
          ? en
            ? 'Pure linear document flow with no tables.'
            : 'Flujo lineal puro sin tablas.'
          : en
            ? `${tables.length} simple 1-level table(s) with no merged cells (ideal for flight hours).`
            : `${tables.length} tabla(s) simple(s) de 1 nivel sin celdas combinadas (ideal para horas de vuelo).`,
    });
  }

  // 3. Multi-column / layout CSS traps
  const hasGrid = /display\s*:\s*(inline-)?grid/i.test(cssText);
  const hasColumns = /column-count\s*:/i.test(cssText) || /\bcolumns\s*:/i.test(cssText);
  const hasFloat = /float\s*:\s*(left|right)/i.test(cssText);
  const hasAbsolute = /position\s*:\s*(absolute|fixed)/i.test(cssText);
  const hasFlex = /display\s*:\s*(inline-)?flex/i.test(cssText);

  const layoutIssues: string[] = [];
  if (hasGrid) layoutIssues.push('display: grid');
  if (hasColumns) layoutIssues.push('column-count');
  if (hasFloat) layoutIssues.push('float');
  if (hasAbsolute) layoutIssues.push('position: absolute/fixed');

  if (layoutIssues.length > 0) {
    checks.push({
      id: 'layout-columns',
      title: en
        ? 'Conflicting multi-column or positioned layout'
        : 'Diseño multi-columna o posicionamiento conflictivo',
      category: 'structure',
      status: 'error',
      impact: 15,
      message: en
        ? `Detected risky CSS layout rules for ATS reading order: ${layoutIssues.join(', ')}.`
        : `Se detectaron reglas CSS riesgosas para el orden de lectura ATS: ${layoutIssues.join(', ')}.`,
      suggestion: en
        ? 'Use a single-column vertical flow. Multi-column, float, or grid layouts often mix columns together during PDF text extraction.'
        : 'Usa una sola columna con flujo vertical normal. Los layouts multi-columna o con float/grid suelen mezclar columnas al extraerse a texto plano.',
    });
  } else if (hasFlex) {
    checks.push({
      id: 'layout-columns',
      title: en ? 'Flexbox layout detected' : 'Uso de Flexbox detectado',
      category: 'structure',
      status: 'warning',
      impact: 5,
      message: en
        ? 'Detected display: flex. Usually fine for short rows, though some PDF parsers may alter visual order.'
        : 'Se detectó display: flex. Puede funcionar en filas cortas, pero puede alterar el orden visual en algunos PDF parsers.',
      suggestion: en
        ? 'Check the "ATS Plain Text" tab to confirm reading order is intact.'
        : 'Verifica la pestaña "Así lo lee un ATS" para confirmar que el orden de lectura es correcto.',
    });
  } else {
    checks.push({
      id: 'layout-columns',
      title: en ? 'Single-column linear flow' : 'Flujo lineal de una sola columna',
      category: 'structure',
      status: 'pass',
      impact: 0,
      message: en
        ? 'Strictly top-to-bottom reading order, 100% predictable for Workday, Taleo, and Greenhouse.'
        : 'Lectura estrictamente lineal de arriba a abajo, 100% predecible para Workday, Taleo y Greenhouse.',
    });
  }

  // 4. Fonts check
  const fontMatches = Array.from(cssText.matchAll(/font-family\s*:\s*([^;}\n]+)/gi));
  const unsafeFonts = new Set<string>();
  for (const match of fontMatches) {
    const rawList = match[1].split(',');
    const primaryFont = rawList[0]?.replace(/['"]/g, '').trim().toLowerCase();
    if (primaryFont && !SAFE_ATS_FONTS.has(primaryFont)) {
      unsafeFonts.add(rawList[0].replace(/['"]/g, '').trim());
    }
  }

  if (unsafeFonts.size > 0) {
    checks.push({
      id: 'fonts',
      title: en ? 'Non-standard fonts detected' : 'Fuentes no estándar detectadas',
      category: 'formatting',
      status: 'warning',
      impact: 6,
      message: en
        ? `Custom font(s) found: ${Array.from(unsafeFonts).join(', ')}.`
        : `Fuente(s) personalizadas encontradas: ${Array.from(unsafeFonts).join(', ')}.`,
      suggestion: en
        ? 'Use ATS-safe system fonts like Arial, Calibri, Helvetica, Georgia, or Times New Roman to avoid glyph encoding issues in PDFs.'
        : 'Usa fuentes estándar seguras para ATS como Arial, Calibri, Helvetica, Georgia o Times New Roman para evitar errores de codificación de glifos en el PDF.',
    });
  } else {
    checks.push({
      id: 'fonts',
      title: en ? 'Standard ATS-safe typography' : 'Tipografía estándar ATS',
      category: 'formatting',
      status: 'pass',
      impact: 0,
      message: en
        ? 'Uses clean, universally supported fonts with reliable Unicode text extraction.'
        : 'Se utilizan fuentes seguras y universales con codificación Unicode limpia.',
    });
  }

  // 5. CSS pseudo-element content & header/footer traps
  const hasPseudoContent = /::?(before|after)[^{]*\{[^}]*content\s*:\s*["'][^"']+["']/i.test(cssText);
  const hasHeaderFooterTags = doc.querySelectorAll('header, footer').length > 0;

  if (hasPseudoContent || hasHeaderFooterTags) {
    const reasons: string[] = [];
    if (hasPseudoContent) {
      reasons.push(en ? 'text generated via CSS ::before/::after' : 'texto generado vía CSS ::before/::after');
    }
    if (hasHeaderFooterTags) {
      reasons.push(en ? '<header> or <footer> tags' : 'etiquetas <header> o <footer>');
    }
    checks.push({
      id: 'css-traps',
      title: en ? 'Elements some ATS parsers ignore' : 'Elementos que algunos ATS ignoran',
      category: 'formatting',
      status: 'warning',
      impact: 6,
      message: en
        ? `Detected: ${reasons.join(' and ')}.`
        : `Detectado: ${reasons.join(' y ')}.`,
      suggestion: en
        ? 'Avoid placing contact info inside <header>/<footer> or CSS content:; use <div class="cv-top"> and real DOM text.'
        : 'Evita poner datos de contacto dentro de <header>/<footer> o texto en CSS content:; usa <div class="cv-top"> y texto real en el HTML.',
    });
  } else {
    checks.push({
      id: 'css-traps',
      title: en ? 'No hidden CSS text or <header>/<footer> traps' : 'Sin texto oculto en CSS ni <header>/<footer>',
      category: 'formatting',
      status: 'pass',
      impact: 0,
      message: en
        ? 'All essential content lives directly inside the main semantic DOM body.'
        : 'Todo el contenido relevante vive directamente en el cuerpo semántico del DOM.',
    });
  }

  // 6. Emojis / special icon glyphs
  const hasEmojiOrPua = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uE000-\uF8FF]/u.test(extractedText);
  if (hasEmojiOrPua) {
    checks.push({
      id: 'special-chars',
      title: en ? 'Emojis or icon font glyphs detected' : 'Emojis o iconos Unicode detectados',
      category: 'formatting',
      status: 'warning',
      impact: 7,
      message: en
        ? 'Found emojis or private-use icon font symbols in extracted text.'
        : 'Se encontraron emojis o símbolos de fuentes de iconos en el texto.',
      suggestion: en
        ? 'Replace emojis (✈️, 📞, 📧) with plain labels ("Email:", "Phone:") or standard separators ("|", "·").'
        : 'Reemplaza emojis (✈️, 📞, 📧) por texto claro ("Email:", "Tel:") o separadores estándar ("|", "·").',
    });
  } else {
    checks.push({
      id: 'special-chars',
      title: en ? 'Clean UTF-8 characters (no emojis/icon glyphs)' : 'Caracteres limpios sin emojis ni glifos corruptos',
      category: 'formatting',
      status: 'pass',
      impact: 0,
      message: en
        ? 'Clean text compatible with any UTF-8 ATS parser.'
        : 'Texto limpio compatible con cualquier parser UTF-8.',
    });
  }

  // 7. Semantic heading hierarchy
  const h1Count = doc.querySelectorAll('h1').length;
  const h2Count = doc.querySelectorAll('h2').length;

  if (h1Count !== 1 || h2Count < 2) {
    checks.push({
      id: 'headings',
      title: en ? 'Semantic heading hierarchy' : 'Jerarquía semántica de encabezados',
      category: 'structure',
      status: h1Count === 0 ? 'error' : 'warning',
      impact: h1Count === 0 ? 10 : 5,
      message: en
        ? `Found ${h1Count} <h1> tag(s) and ${h2Count} <h2> section heading(s).`
        : `Encontrados ${h1Count} etiqueta(s) <h1> y ${h2Count} secciones <h2>.`,
      suggestion: en
        ? 'Use exactly one <h1> for your full name and clear <h2> tags for each resume section.'
        : 'Usa exactamente un <h1> para tu nombre completo y etiquetas <h2> claras para cada sección del CV.',
    });
  } else {
    checks.push({
      id: 'headings',
      title: en ? 'Proper semantic headings (<h1> + <h2>)' : 'Jerarquía semántica correcta (<h1> + <h2>)',
      category: 'structure',
      status: 'pass',
      impact: 0,
      message: en
        ? `1 primary <h1> heading and ${h2Count} structured <h2> sections.`
        : `1 encabezado principal <h1> y ${h2Count} secciones estructuradas con <h2>.`,
    });
  }

  // 8. Contact info detectable in plain text
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(extractedText);
  const hasPhone = /(?:\+?\d[\d\s().-]{7,}\d)/.test(extractedText);

  if (!hasEmail || !hasPhone) {
    const missing = en
      ? [!hasEmail ? 'email' : '', !hasPhone ? 'phone number' : ''].filter(Boolean).join(' and ')
      : [!hasEmail ? 'email' : '', !hasPhone ? 'teléfono' : ''].filter(Boolean).join(' y ');
    checks.push({
      id: 'contact',
      title: en ? 'Incomplete contact details' : 'Datos de contacto incompletos',
      category: 'aviation',
      status: 'error',
      impact: 12,
      message: en
        ? `Could not detect ${missing} in extracted plain text.`
        : `No se detectó ${missing} en el texto extraído.`,
      suggestion: en
        ? 'Include a professional email address and phone number with international prefix (+34, +1, etc.) in plain text.'
        : 'Incluye correo electrónico profesional y teléfono con prefijo internacional (+34, +1, etc.) en texto plano.',
    });
  } else {
    checks.push({
      id: 'contact',
      title: en ? 'Parseable contact details (Email & Phone)' : 'Contacto parseable (Email y Teléfono)',
      category: 'aviation',
      status: 'pass',
      impact: 0,
      message: en
        ? 'ATS can accurately extract your email address and phone number.'
        : 'El ATS puede extraer correctamente tu correo electrónico y número telefónico.',
    });
  }

  // 9. Aviation keywords & essentials
  const detectedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of AVIATION_KEYWORDS) {
    if (kw.pattern.test(extractedText)) {
      detectedKeywords.push(kw.label[lang]);
    } else {
      missingKeywords.push(kw.label[lang]);
    }
  }

  if (missingKeywords.length >= 3) {
    checks.push({
      id: 'aviation-keywords',
      title: en ? 'Missing essential pilot qualifications' : 'Faltan datos aeronáuticos esenciales',
      category: 'aviation',
      status: 'error',
      impact: 14,
      message: en
        ? `Missing ${missingKeywords.length} key pilot categories: ${missingKeywords.slice(0, 3).join(', ')}.`
        : `Faltan ${missingKeywords.length} bloques clave de piloto: ${missingKeywords.slice(0, 3).join(', ')}.`,
      suggestion: en
        ? 'Ensure you include license (ATPL/CPL/ATP), authority (EASA/FAA), flight hours (TT/PIC/SIC), Class 1 Medical, and ICAO English level.'
        : 'Asegúrate de incluir licencia (ATPL/CPL/ATP), autoridad (EASA/FAA), horas de vuelo (TT/PIC/SIC), certificado médico Clase 1 y nivel de inglés OACI.',
    });
  } else if (missingKeywords.length > 0) {
    checks.push({
      id: 'aviation-keywords',
      title: en ? 'Aviation checklist nearly complete' : 'Checklist aeronáutico casi completo',
      category: 'aviation',
      status: 'warning',
      impact: missingKeywords.length * 3,
      message: en
        ? `Not explicitly detected: ${missingKeywords.join(', ')}.`
        : `No detectado explícitamente: ${missingKeywords.join(', ')}.`,
      suggestion: en
        ? 'Adding these exact terms maximizes automated keyword matching on airline recruiting portals.'
        : 'Añade estos términos exactos para maximizar el emparejamiento automático en portales de aerolíneas.',
    });
  } else {
    checks.push({
      id: 'aviation-keywords',
      title: en ? 'Complete aviation coverage (7/7)' : 'Cobertura aeronáutica completa (7/7)',
      category: 'aviation',
      status: 'pass',
      impact: 0,
      message: en
        ? 'Licenses, authority, flight hours, Class 1 Medical, ICAO English, ratings, and CRM/SOP all detected.'
        : 'Licencias, autoridad, horas de vuelo, médico Clase 1, inglés OACI, habilitaciones y CRM/SOP detectados.',
    });
  }

  // 10. Length / density check
  if (wordCount < 140) {
    checks.push({
      id: 'length',
      title: en ? 'Resume content is quite brief' : 'Contenido demasiado breve',
      category: 'aviation',
      status: 'warning',
      impact: 8,
      message: en
        ? `Only ${wordCount} words extracted. May look incomplete to airline recruiters.`
        : `Solo se extrajeron ${wordCount} palabras. Puede parecer incompleto para reclutadores de aerolíneas.`,
      suggestion: en
        ? 'Expand on fleet flight hours, operational experience, and ATO/MCC training.'
        : 'Amplía el detalle de horas por flota, experiencia operacional y formación ATO/MCC.',
    });
  } else if (wordCount > 950) {
    checks.push({
      id: 'length',
      title: en ? 'High word count for a pilot CV' : 'Extensión elevada para CV de piloto',
      category: 'aviation',
      status: 'warning',
      impact: 5,
      message: en
        ? `${wordCount} words detected. Commercial aviation standards favor 1 page (max 2 for senior Captains).`
        : `${wordCount} palabras detectadas. En aviación comercial se recomienda mantener el CV en 1 página (máx. 2 para comandantes senior).`,
      suggestion: en
        ? 'Condense bullets into measurable operational achievements to keep impact within 1–2 pages.'
        : 'Sintetiza las viñetas a logros operacionales concretos para mantener impacto en 1–2 páginas.',
    });
  } else {
    checks.push({
      id: 'length',
      title: en ? 'Optimal length & density' : 'Densidad y extensión óptimas',
      category: 'aviation',
      status: 'pass',
      impact: 0,
      message: en
        ? `${wordCount} words extracted — ideal range for quick recruiter review and ATS parsing.`
        : `${wordCount} palabras extraídas — rango ideal para lectura rápida de reclutadores y ATS.`,
    });
  }

  const totalPenalty = checks.reduce((sum, item) => sum + item.impact, 0);
  const score = Math.max(0, Math.min(100, 100 - totalPenalty));

  const errorCount = checks.filter((c) => c.status === 'error').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;
  const passCount = checks.filter((c) => c.status === 'pass').length;

  let grade: AtsReport['grade'] = 'excellent';
  let gradeLabel = en ? 'Excellent · ATS Ready' : 'Excelente · Listo para ATS';
  if (score < 60 || errorCount >= 2) {
    grade = 'critical';
    gradeLabel = en ? 'High ATS Rejection Risk' : 'Riesgo alto de rechazo ATS';
  } else if (score < 80 || errorCount === 1) {
    grade = 'needs-work';
    gradeLabel = en ? 'Needs ATS Adjustments' : 'Requiere ajustes ATS';
  } else if (score < 94 || warningCount > 0) {
    grade = 'good';
    gradeLabel = en ? 'Very Good · Minor Polish' : 'Muy bueno · Mejoras menores';
  }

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
