import { ToolIcon } from '@dreamylearn/ui';
import { type DragEvent, useId, useState } from 'react';

type FileDropProps = {
  title: string;
  hint: string;
  chooseLabel: string;
  accept: string;
  onFiles: (files: File[]) => void;
};

/** Files by dropping them here, or by the button. */
export function FileDrop({ title, hint, chooseLabel, accept, onFiles }: FileDropProps) {
  const [draggedOver, setDraggedOver] = useState(false);
  const inputId = useId();

  function drop(event: DragEvent) {
    event.preventDefault();
    setDraggedOver(false);
    onFiles(Array.from(event.dataTransfer.files));
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDraggedOver(true);
      }}
      onDragLeave={() => setDraggedOver(false)}
      onDrop={drop}
      className={`flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center ${draggedOver ? 'border-primary bg-primary-soft' : 'border-ink-soft'}`}
    >
      <ToolIcon name="upload" size={28} />
      <p className="font-bold max-sm:hidden">{title}</p>
      <p className="text-ink-soft">{hint}</p>
      <label
        htmlFor={inputId}
        className="inline-flex min-h-11 cursor-pointer items-center rounded-[var(--radius-button)] border-2 border-primary bg-card px-4 font-heading font-semibold text-primary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
      >
        {chooseLabel}
        <input
          id={inputId}
          type="file"
          multiple
          accept={accept}
          className="sr-only"
          onChange={(event) => {
            onFiles(Array.from(event.target.files ?? []));
            // Lets the same file be chosen again after it was removed.
            event.target.value = '';
          }}
        />
      </label>
    </div>
  );
}
