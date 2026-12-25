import { type KeyboardEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useUsageFormat } from './use-usage-format';

type DayBarsProps = { name: string; days: string[]; calls: number[]; total: number; top: number };

/** One AI tool. All tools share the same scale, so the rows can be compared. */
export function DayBars({ name, days, calls, total, top }: DayBarsProps) {
  const { t } = useTranslation();
  const format = useUsageFormat();
  const [chosen, setChosen] = useState<number>();
  const last = days.length - 1;

  function move(event: KeyboardEvent) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    setChosen((now = last) => Math.min(last, Math.max(0, now + step)));
  }

  const reading =
    chosen === undefined
      ? t('aiAccess.usage.callsInAll', { count: total, number: format.count(total) })
      : t('aiAccess.usage.callsOnDay', {
          count: calls[chosen]!,
          number: format.count(calls[chosen]!),
          day: format.day(days[chosen]!),
        });

  return (
    <figure>
      <figcaption className="flex flex-wrap justify-between gap-x-4">
        <span className="min-w-0 font-bold break-words">{name}</span>
        <span aria-live="polite">{reading}</span>
      </figcaption>
      <div className="mt-1 flex gap-2">
        <div
          aria-hidden="true"
          className="flex w-10 shrink-0 flex-col justify-between text-right text-base leading-none text-ink-soft tabular-nums"
        >
          <span>{format.count(top)}</span>
          <span>0</span>
        </div>
        <div
          role="group"
          aria-label={t('aiAccess.usage.barsHint', { name })}
          tabIndex={0}
          onFocus={() => setChosen((now) => now ?? last)}
          onBlur={() => setChosen(undefined)}
          onKeyDown={move}
          onPointerLeave={() => setChosen(undefined)}
          className="flex h-24 min-w-0 flex-1 border-y border-border focus-visible:outline-3 focus-visible:outline-primary"
        >
          {calls.map((value, index) => (
            // The whole column answers to the pointer, not only the small bar.
            <div
              key={days[index]}
              data-day={days[index]}
              onPointerEnter={() => setChosen(index)}
              className={`flex min-w-0 flex-1 items-end justify-center px-px ${chosen === index ? 'bg-surface-muted' : ''}`}
            >
              {value > 0 ? (
                <div
                  className="w-full max-w-6 min-h-0.5 rounded-t-[4px] bg-primary"
                  style={{ height: `${(value / top) * 100}%` }}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="flex justify-between pl-12 text-base text-ink-soft">
        <span>{format.day(days[0]!)}</span>
        <span>{format.day(days[last]!)}</span>
      </div>
    </figure>
  );
}
