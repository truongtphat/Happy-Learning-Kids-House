type TabListProps<Tab extends string> = {
  tabs: readonly { id: Tab; label: string }[];
  selected: Tab;
  onSelect: (tab: Tab) => void;
};

export function TabList<Tab extends string>({ tabs, selected, onSelect }: TabListProps<Tab>) {
  return (
    <div role="tablist" className="flex w-full max-w-xl gap-1 rounded-2xl bg-surface-muted p-1">
      {tabs.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={selected === id}
          className={`min-h-12 flex-1 rounded-xl border-2 px-1 font-heading text-lg font-semibold leading-tight sm:px-2 focus-visible:outline-3 focus-visible:outline-primary ${
            selected === id ? 'border-primary bg-card text-ink' : 'border-transparent text-ink-soft'
          }`}
          onClick={() => onSelect(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
