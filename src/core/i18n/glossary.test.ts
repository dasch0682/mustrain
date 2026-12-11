import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GLOSSARY_RULES, glossaryViolations } from './glossary';

/** SPEC §13 D30: the SPEC §2 glossary, checked over every `src/**\/i18n/*.json`. */
const SRC = join(process.cwd(), 'src');
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}
type Lang = 'en' | 'es' | 'fr';
const tables = walk(SRC).flatMap((file) => {
  const m = /\/i18n\/(en|es|fr)\.json$/.exec(file.split('\\').join('/'));
  return m ? [{ file, lang: m[1] as Lang }] : [];
});
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>;
const value = (lang: Lang, key: string): string => {
  for (const t of tables) {
    if (t.lang !== lang) continue;
    const v = read(t.file)[key];
    if (v !== undefined) return v;
  }
  throw new Error(`missing ${lang} ${key}`);
};

describe('glossary rules', () => {
  it('has rules and they have unique ids', () => {
    expect(GLOSSARY_RULES.length).toBeGreaterThan(10);
    expect(new Set(GLOSSARY_RULES.map((r) => r.id)).size).toBe(GLOSSARY_RULES.length);
  });

  it.each(GLOSSARY_RULES.map((r) => [r.id, r] as const))(
    'rule %s fails on its sample (and only in its languages)',
    (_id, rule) => {
      for (const lang of rule.langs) {
        expect(glossaryViolations(lang, rule.sample).map((v) => v.rule)).toContain(rule.id);
      }
      for (const lang of ['en', 'es', 'fr'] as const) {
        if (rule.langs.includes(lang)) continue;
        expect(glossaryViolations(lang, rule.sample).map((v) => v.rule)).not.toContain(rule.id);
      }
    },
  );

  it('accepts the glossary words', () => {
    expect(
      glossaryViolations('es', 'Abre la configuración y tus ajustes guardados en la app'),
    ).toEqual([]);
    expect(glossaryViolations('fr', 'Ouvrez les réglages et les préréglages dans l’app')).toEqual(
      [],
    );
    expect(glossaryViolations('fr', 'La4 dans le Looper : Répéter A–B, une boucle')).toEqual([]);
    expect(glossaryViolations('es', 'La4 en el Looper: Repetir A–B, un bucle')).toEqual([]);
    expect(glossaryViolations('en', "Open in Looper: the app's A4")).toEqual([]);
  });
});

describe('glossary over every i18n file', () => {
  it('finds the i18n files', () => {
    expect(tables.length).toBeGreaterThanOrEqual(90);
  });

  it('has no ruled-out variant in EN, ES or FR', () => {
    const found: string[] = [];
    for (const { file, lang } of tables) {
      for (const [key, text] of Object.entries(read(file))) {
        for (const v of glossaryViolations(lang, text)) {
          found.push(`${lang} ${key}: "${v.match}" (${v.rule}: use ${v.use})`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  it('names the Looper tool "Looper" in EN, ES and FR', () => {
    for (const lang of ['en', 'es', 'fr'] as const) {
      expect(value(lang, 'looper.name')).toBe('Looper');
      expect(value(lang, 'settings.the.looper')).toMatch(/Looper$/);
      expect(value(lang, 'recorder.looper.open')).toMatch(/Looper$/);
      expect(value(lang, 'recorder.feature.looper')).toMatch(/Looper$/);
    }
  });

  it('labels the Player A–B feature "Répéter A–B" / "Repetir A–B"', () => {
    for (const key of ['player.loop.label', 'player.loop.toggle']) {
      expect(value('fr', key)).toBe('Répéter A–B');
      expect(value('es', key)).toBe('Repetir A–B');
    }
  });

  it('says La4 in FR and ES, A4 in EN, including the Tuner panel', () => {
    expect(value('fr', 'tuner.advanced.a4')).toBe('Référence La4');
    expect(value('es', 'tuner.advanced.a4')).toBe('Referencia La4');
    expect(value('en', 'tuner.advanced.a4')).toBe('A4 reference');
  });

  it('has one word for settings in ES, none for the A4 as "common to all tools" in FR', () => {
    const all = tables.filter((t) => t.lang === 'es').flatMap((t) => Object.values(read(t.file)));
    expect(all.filter((s) => /\bajustes?\b(?! guardad)/i.test(s))).toEqual([]);
    const fr = tables.filter((t) => t.lang === 'fr').flatMap((t) => Object.values(read(t.file)));
    expect(fr.filter((s) => /commune à tous les outils/i.test(s))).toEqual([]);
  });
});
