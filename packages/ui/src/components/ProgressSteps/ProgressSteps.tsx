import { Icon } from '../Icon/Icon';

export type ProgressStepsProps = {
  total: number;
  /** Steps finished so far; the one after them is the current step. */
  done: number;
  label: string;
  /** Gives the steps a plain background, so they stay readable on a picture. */
  onPicture?: boolean;
};

export function ProgressSteps({ total, done, label, onPicture = false }: ProgressStepsProps) {
  return (
    <div className="flex flex-1 justify-center">
      <span className="sr-only">{label}</span>
      <ol
        aria-hidden="true"
        className={`flex items-center gap-1.5 md:gap-2.5 ${onPicture ? 'rounded-full bg-card px-3 py-2' : ''}`}
      >
        {Array.from({ length: total }, (_, index) => {
          const state = index < done ? 'done' : index === done ? 'current' : 'ahead';
          return (
            <li
              key={index}
              data-step={state}
              className={`grid h-5.5 place-items-center rounded-full border-3 text-white md:h-7 ${STEP_CLASSES[state]}`}
            >
              {state === 'done' ? <Icon name="check" size={14} /> : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const STEP_CLASSES = {
  done: 'w-5.5 border-success bg-success md:w-7',
  current: 'w-8 border-primary bg-card md:w-10',
  ahead: 'w-5.5 border-border bg-surface-muted md:w-7',
} as const;
