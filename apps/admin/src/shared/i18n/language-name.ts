/** "English" or "Tiếng Anh" for "en", in the language of the interface. */
export function languageName(code: string, interfaceLanguage: string): string {
  return new Intl.DisplayNames(interfaceLanguage, { type: 'language' }).of(code) ?? code;
}
