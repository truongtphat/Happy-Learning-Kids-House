import { ToolIcon } from '@dreamylearn/ui';

type SearchFieldProps = { label: string; value: string; onChange: (value: string) => void };

export function SearchField({ label, value, onChange }: SearchFieldProps) {
  return (
    <label className="flex min-h-11 flex-1 basis-64 items-center gap-2 rounded-xl border border-ink-soft bg-card px-3 focus-within:outline-3 focus-within:outline-primary">
      <ToolIcon name="search" size={20} />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-soft"
      />
    </label>
  );
}
