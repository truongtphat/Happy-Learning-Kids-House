import type { Language } from '@dreamylearn/language';
import type { ReactNode } from 'react';

type QuestionTitleProps = { language: Language; children: ReactNode };

export function QuestionTitle({ language, children }: QuestionTitleProps) {
  return (
    <h1
      lang={language}
      className="text-balance font-heading text-[length:var(--text-prompt)] leading-tight lg:text-4xl lg:short:text-3xl sideways-phone:text-2xl"
    >
      {children}
    </h1>
  );
}
