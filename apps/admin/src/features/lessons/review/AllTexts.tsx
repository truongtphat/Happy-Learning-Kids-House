import { LANGUAGES } from '@dreamylearn/language';
import { type LessonPack, validateLessonPack } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import { textsOf } from './all-texts';
import { correctAnswer } from './correct-answer';
import { TextTable } from './TextTable';

type AllTextsProps = { content: { activities?: { id: string; type?: string }[] } };

/** Every text of the lesson, also feedback and hints that a quick play does not show. */
export function AllTexts({ content }: AllTextsProps) {
  const { t } = useTranslation();
  const { activities = [], ...details } = content;
  const checked = validateLessonPack(content);

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <h3 className="font-bold">{t('editor.metadata.title')}</h3>
        <TextTable caption={t('editor.metadata.title')} entries={textsOf(details)} />
      </section>
      {activities.map((activity, index) => {
        const format = t(`editor.activityTypes.${activity.type}`, {
          defaultValue: activity.type ?? '',
        });
        const title = `${t('editor.activities.item', { number: index + 1 })} · ${format}`;
        return (
          <section key={activity.id} className="flex flex-col gap-2">
            <h3 className="font-bold">{title}</h3>
            {checked.ok ? <RightAnswer activity={checked.value.activities[index]} /> : null}
            <TextTable caption={title} entries={textsOf(activity)} />
          </section>
        );
      })}
    </div>
  );
}

function RightAnswer({ activity }: { activity: LessonPack['activities'][number] | undefined }) {
  const { t } = useTranslation();
  if (!activity) return null;
  const answers = LANGUAGES.map((language) => correctAnswer(activity, language).join('; '));
  const texts = [...new Set(answers)].filter(Boolean);
  return (
    <p className="rounded-xl bg-success-soft px-4 py-2">
      <strong>{t('review.rightAnswer')}</strong>{' '}
      {texts.length > 0 ? texts.join(' | ') : t('review.ownWords')}
    </p>
  );
}
