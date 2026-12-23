export type FilterOption<T extends string> = { value: T; label: string; count?: number };

type FilterButtonsProps<T extends string> = {
  label: string;
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function FilterButtons<T extends string>({
  label,
  options,
  value,
  onChange,
}: FilterButtonsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap rounded-xl bg-surface-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-11 rounded-lg px-4 font-bold focus-visible:outline-3 focus-visible:outline-primary aria-pressed:bg-card aria-pressed:shadow-soft"
        >
          {option.label}
          {option.count === undefined ? null : ` ${option.count}`}
        </button>
      ))}
    </div>
  );
}
