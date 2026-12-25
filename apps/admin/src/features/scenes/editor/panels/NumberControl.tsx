import { useState } from 'react';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';

type NumberControlProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** The slider was let go, or the field was left. */
  onEnd: () => void;
};

/** A slider for the eye and a field for exact numbers. */
export function NumberControl({ label, value, min, max, onChange, onEnd }: NumberControlProps) {
  // While typing "12", the "1" alone may be outside the limits: it is kept, but not used.
  const [typed, setTyped] = useState<string>();

  function type(text: string) {
    setTyped(text);
    const next = Number(text);
    if (text.trim() !== '' && next >= min && next <= max) onChange(next);
  }

  return (
    <div className="flex items-center gap-3">
      <label className="flex min-w-0 flex-1 flex-col">
        {label}
        <input
          type="range"
          min={min}
          max={max}
          step={0.5}
          value={value}
          className="h-11 w-full accent-primary"
          onChange={(event) => onChange(Number(event.target.value))}
          onPointerUp={onEnd}
          onKeyUp={onEnd}
          onBlur={onEnd}
        />
      </label>
      <input
        type="number"
        aria-label={label}
        min={min}
        max={max}
        step={0.1}
        value={typed ?? value}
        className={`${INPUT_CLASSES} max-w-24`}
        onChange={(event) => type(event.target.value)}
        onBlur={() => {
          setTyped(undefined);
          onEnd();
        }}
      />
    </div>
  );
}
