import { useTranslation } from 'react-i18next';

const AREAS = [
  'lessons',
  'curriculum',
  'levels',
  'coloring',
  'scenes',
  'pictures',
  'sound',
  'ideas',
] as const;

type AreaPickerProps = { chosen: readonly string[]; onChange: (areas: string[]) => void };

export function AreaPicker({ chosen, onChange }: AreaPickerProps) {
  const { t } = useTranslation();
  return (
    <fieldset>
      <legend className="mb-1">{t('aiAccess.areasLabel')}</legend>
      <div className="grid sm:grid-cols-2">
        {AREAS.map((area) => (
          <label key={area} className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-primary"
              checked={chosen.includes(area)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...chosen, area]
                    : chosen.filter((other) => other !== area),
                )
              }
            />
            {t(`aiAccess.areas.${area}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
