import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import type { ArtCorner } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import { colorName } from './color-name';
import type { CrayonChoice } from './crayon-choice';
import { CrayonShape } from './CrayonShape';

const COLORS_ON_A_BOX = 6;

export type CrayonBoxProps = {
  boxes: ArtCorner['boxes'];
  choice: CrayonChoice;
  onChoose: (change: Partial<CrayonChoice>) => void;
};

export function CrayonBox({ boxes, choice, onChoose }: CrayonBoxProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const box = boxes.find(({ id }) => id === choice.boxId) ?? boxes[0]!;

  return (
    <div className="flex min-h-0 flex-col justify-center gap-2 overflow-y-auto upright:gap-1 flat:flex-row-reverse">
      {boxes.length > 1 ? (
        <div
          role="group"
          aria-label={t('draw.boxes')}
          className="flex shrink-0 gap-1.5 wide:max-w-33 wide:flex-wrap flat:flex-col flat:overflow-y-auto"
        >
          {boxes.map(({ id, name, colors }) => (
            <button
              key={id}
              type="button"
              aria-label={localize(name, language)}
              aria-pressed={id === box.id}
              onClick={() => onChoose({ boxId: id })}
              className="grid h-14 min-w-14 flex-1 grid-cols-[repeat(3,10px)] place-content-center gap-1 rounded-2xl border-3 border-transparent bg-card focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-primary aria-pressed:border-ink flat:flex-none"
            >
              {colors.slice(0, COLORS_ON_A_BOX).map((color, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className="h-3.5 rounded-t-[3px] rounded-b-[1px]"
                  style={{ background: color }}
                />
              ))}
            </button>
          ))}
        </div>
      ) : null}
      <div
        role="radiogroup"
        aria-label={t('draw.crayons')}
        className="grid gap-1 wide:max-h-[520px] wide:flex-1 wide:auto-rows-[minmax(56px,1fr)] wide:grid-cols-[repeat(2,64px)] flat:auto-rows-[56px] flat:grid-cols-[repeat(3,56px)] flat:content-center upright:auto-rows-[56px] upright:grid-cols-6"
      >
        {box.colors.map((color, index) => (
          <label
            key={`${box.id}-${index}`}
            className="relative grid place-items-center overflow-hidden rounded-[14px] border-3 border-transparent has-checked:border-ink has-checked:bg-card has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name="crayon"
              aria-label={t(`draw.colors.${colorName(color)}`)}
              // A box may hold a color twice.
              checked={!choice.erasing && box.colors.indexOf(choice.color) === index}
              onChange={() => onChoose({ boxId: box.id, color, erasing: false })}
              className="peer absolute inset-0 cursor-pointer opacity-0"
            />
            <CrayonShape
              color={color}
              className="pointer-events-none w-15 translate-x-1.5 transition-transform motion-reduce:transition-none peer-checked:translate-x-0 flat:w-12.5 upright:w-13.5 upright:translate-x-0 upright:translate-y-1.5 upright:rotate-90 upright:peer-checked:translate-y-0"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
