import { splitBlanks, type TextPart } from '@dreamylearn/lesson-schema';
import { Fragment, type ReactNode } from 'react';

import { BLANK_TEXT_CLASSES } from './blank-classes';

type BlankSentenceProps = {
  text: string;
  renderBlank: (blankId: string) => ReactNode;
};

/** The sentence with its blanks. A blank stays on one line with the letters it belongs to. */
export function BlankSentence({ text, renderBlank }: BlankSentenceProps) {
  const words = text.trim().split(/\s+/).map(splitBlanks);
  return (
    <p className={`text-center font-heading text-ink ${BLANK_TEXT_CLASSES}`}>
      {words.map((parts, index) => (
        <Fragment key={index}>
          {index > 0 ? ' ' : null}
          {parts.some(({ kind }) => kind === 'blank') ? (
            <span className="whitespace-nowrap">
              {parts.map((part, partIndex) => (
                <Fragment key={partIndex}>{renderPart(part, renderBlank)}</Fragment>
              ))}
            </span>
          ) : (
            parts.map((part) => renderPart(part, renderBlank))
          )}
        </Fragment>
      ))}
    </p>
  );
}

function renderPart(part: TextPart, renderBlank: BlankSentenceProps['renderBlank']): ReactNode {
  return part.kind === 'blank' ? renderBlank(part.id) : part.text;
}
