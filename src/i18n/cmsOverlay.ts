// Texts from the CMS on top of the bundled ones (ADR-070). The bundled JSON is never changed: each call starts from
// it again, so a label removed in the CMS, another language or a sign-out gives the app's own text back.
import ar from './ar.json';
import en from './en.json';
import fr from './fr.json';
import { i18n } from './index';
import type { Language } from './languages';

/** i18n path → text. */
export type TextOverrides = Record<string, string>;

type Tree = { [key: string]: string | Tree };
const BUNDLED: Record<Language, Tree> = { en, ar, fr };
const applied: Partial<Record<Language, string>> = {};

export function bundledText(language: Language, path: string): string | undefined {
  let node: string | Tree | undefined = BUNDLED[language];
  for (const part of path.split('.')) {
    node = typeof node === 'object' ? node[part] : undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

function withText(tree: Tree, parts: string[], text: string): Tree {
  const [head, ...rest] = parts;
  if (rest.length === 0) {
    return { ...tree, [head]: text };
  }
  const child = tree[head];
  return { ...tree, [head]: withText(typeof child === 'object' ? child : {}, rest, text) };
}

/** Shows these texts in `language`, and only these: earlier ones go. Mounted screens re-render (`bindI18nStore`). */
export function setTextOverrides(language: Language, overrides: TextOverrides): void {
  const signature = JSON.stringify(overrides);
  if ((applied[language] ?? '{}') === signature) {
    return;
  }
  applied[language] = signature;
  let tree = BUNDLED[language];
  for (const [path, text] of Object.entries(overrides)) {
    tree = withText(tree, path.split('.'), text);
  }
  i18n.addResourceBundle(language, 'translation', tree, false, true);
}
