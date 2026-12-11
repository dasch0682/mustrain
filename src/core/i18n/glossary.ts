/**
 * The UI glossary check (SPEC §13 D30, glossary in SPEC §2): one word per idea in every EN, ES and
 * FR string. Each rule names a ruled-out variant with a pattern, the languages it applies to, and
 * a sample text that must break it (the test proves every rule fails on its sample). Wording only:
 * keys never change with the glossary.
 */
export interface GlossaryRule {
  id: string;
  /** What the glossary says instead. */
  use: string;
  langs: readonly ('en' | 'es' | 'fr')[];
  pattern: RegExp;
  /** A text that must be reported by this rule. */
  sample: string;
}

export const GLOSSARY_RULES: readonly GlossaryRule[] = [
  {
    id: 'app-en',
    use: 'app',
    langs: ['en'],
    pattern: /\bapplication\b/i,
    sample: 'Close the application',
  },
  {
    id: 'app-es',
    use: 'app',
    langs: ['es'],
    pattern: /\baplicaci[óo]n\b/i,
    sample: 'Cierra la aplicación',
  },
  {
    id: 'app-fr-appli',
    use: 'app',
    langs: ['fr'],
    pattern: /\bappli\b/i,
    sample: 'Mettez l’appli à jour',
  },
  {
    id: 'app-fr-application',
    use: 'app',
    langs: ['fr'],
    pattern: /\bapplication\b/i,
    sample: 'Fermez l’application',
  },
  {
    id: 'settings-es-ajuste',
    use: 'configuración',
    langs: ['es'],
    pattern: /\bajustes?\b(?! guardad)/i,
    sample: 'Abre los ajustes',
  },
  {
    id: 'settings-es-parametros',
    use: 'configuración',
    langs: ['es'],
    pattern: /\bpar[áa]metros?\b/i,
    sample: 'Abre los parámetros',
  },
  {
    id: 'settings-fr-parametres',
    use: 'réglages',
    langs: ['fr'],
    pattern: /\bparam[èe]tres?\b/i,
    sample: 'Ouvrez les paramètres',
  },
  {
    id: 'preset-es-preajuste',
    use: 'ajuste guardado',
    langs: ['es'],
    pattern: /\bpreajustes?\b|\bpresets?\b/i,
    sample: 'Importar preajuste',
  },
  {
    id: 'preset-fr-preset',
    use: 'préréglage',
    langs: ['fr'],
    pattern: /\bpresets?\b|\bpr[ée]set\b/i,
    sample: 'Importer un preset',
  },
  {
    id: 'looper-en-lowercase',
    use: 'Looper',
    langs: ['en'],
    pattern: /\blooper\b/,
    sample: 'Open in looper',
  },
  {
    id: 'looper-es-name',
    use: 'Looper',
    langs: ['es'],
    pattern: /\bBucle\b|\blooper\b/,
    sample: 'Abrir en el Bucle',
  },
  {
    id: 'looper-fr-name',
    use: 'Looper',
    langs: ['fr'],
    pattern: /\bBoucle\b|\blooper\b/,
    sample: 'Ouvrir dans la Boucle',
  },
  { id: 'ab-es', use: 'Repetir A–B', langs: ['es'], pattern: /\bbucle A–B/i, sample: 'Bucle A–B' },
  {
    id: 'ab-fr',
    use: 'Répéter A–B',
    langs: ['fr'],
    pattern: /\bboucle A–B/i,
    sample: 'Boucle A–B',
  },
  { id: 'a4-es-fr', use: 'La4', langs: ['es', 'fr'], pattern: /\bA4\b/, sample: 'Référence A4' },
  {
    id: 'fr-common-to-all-tools',
    use: 'wording of D21',
    langs: ['fr'],
    pattern: /commune à tous les outils/i,
    sample: 'La4 est commune à tous les outils',
  },
  { id: 'apostrophe-fr', use: '’ (typographic)', langs: ['fr'], pattern: /'/, sample: "l'app" },
  { id: 'apostrophe-es', use: "' (straight)", langs: ['es'], pattern: /’/, sample: 'l’app' },
  {
    id: 'apostrophe-en',
    use: "' (straight)",
    langs: ['en'],
    pattern: /’/,
    sample: 'the app’s storage',
  },
];

export interface GlossaryViolation {
  rule: string;
  use: string;
  match: string;
}

/** Ruled-out variants found in one text of a language. */
export function glossaryViolations(lang: 'en' | 'es' | 'fr', text: string): GlossaryViolation[] {
  const out: GlossaryViolation[] = [];
  // Placeholder names such as {preset} are code, not wording.
  const wording = text.replace(/\{[^}]*\}/g, '{}');
  for (const rule of GLOSSARY_RULES) {
    if (!rule.langs.includes(lang)) continue;
    const m = rule.pattern.exec(wording);
    if (m) out.push({ rule: rule.id, use: rule.use, match: m[0] });
  }
  return out;
}
