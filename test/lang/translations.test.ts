// Every language has the same keys as English and uses the same {params} in each text.
import { test } from 'vitest';
import assert from 'node:assert';
import en from '../../src/lang/en.json';
import es from '../../src/lang/es.json';
import pl from '../../src/lang/pl.json';
import { DATA_LOCALES, DEFAULT_LANGUAGE } from '../../src/core/data/locales.ts';
import { LANGUAGE_CODES, Translator } from '../../src/shared/i18n/Translator.ts';

const base: Record<string, string> = en;
const paramsOf = (text: string) => [...new Set(text.match(/\{\w+\}/g) || [])].sort();

for (const [lang, dict] of Object.entries<Record<string, string>>({ es, pl })) {
  test(`${lang}: same keys as English, no empty text`, () => {
    assert.deepStrictEqual(Object.keys(dict).sort(), Object.keys(base).sort());
    assert.deepStrictEqual(Object.keys(dict).filter((k) => !dict[k].trim()), []);
  });

  test(`${lang}: same params as English`, () => {
    const different = Object.keys(base).filter((k) => paramsOf(dict[k]).join() !== paramsOf(base[k]).join());
    assert.deepStrictEqual(different, []);
  });
}

test('Spanish is the default and every app language has a Data Dragon locale', () => {
  assert.strictEqual(DEFAULT_LANGUAGE, 'es');
  assert.deepStrictEqual(LANGUAGE_CODES.slice().sort(), Object.keys(DATA_LOCALES).sort());
  assert.strictEqual(new Translator('es').t('nav.items'), 'Objetos');
  assert.strictEqual(new Translator('es').locale, 'es-MX');
});
