/**
 * Moves the focus to a field of the form. Fields carry their place in `data-field`; when the exact
 * one is not there ("choices" is a list), the first field inside it or around it is used.
 */
export function focusField(form: HTMLElement, field: string): void {
  const fields = [...form.querySelectorAll<HTMLElement>('[data-field]')];
  const target = findField(fields, field);
  target?.closest('details')?.setAttribute('open', '');
  (target ?? form).focus();
  (target ?? form).scrollIntoView?.({ block: 'center' });
}

function findField(fields: HTMLElement[], field: string): HTMLElement | undefined {
  for (let path = field; path !== ''; path = path.slice(0, Math.max(0, path.lastIndexOf('.')))) {
    const match =
      fields.find((element) => element.dataset.field === path) ??
      fields.find((element) => element.dataset.field?.startsWith(`${path}.`));
    if (match) return match;
  }
  return undefined;
}
