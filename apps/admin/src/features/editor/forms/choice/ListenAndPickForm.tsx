import type { AudioSlot, ListenAndPickActivity } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import type { ActivityFormProps } from '../../activity-forms';
import { LocalizedTextField } from '../../LocalizedTextField';
import { ChoiceListEditor } from './ChoiceListEditor';

interface ListenAndPickFormProps {
  activity: ListenAndPickActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

interface AudioFileEntry {
  key: string;
  language: string;
  voiceId: string;
  file: string;
}

function listAudioFiles(audio: AudioSlot): AudioFileEntry[] {
  return Object.entries(audio).flatMap(([language, voices]) =>
    Object.entries(voices ?? {}).map(([voiceId, file]) => ({
      key: `${language}/${voiceId}`,
      language,
      voiceId,
      file,
    })),
  );
}

export function ListenAndPickForm({ activity, readOnly, onChange }: ListenAndPickFormProps) {
  const { t } = useTranslation();
  const audioFiles = listAudioFiles(activity.targetAudio);

  return (
    <div className="flex flex-col gap-6">
      <ChoiceListEditor
        choices={activity.choices}
        readOnly={readOnly}
        onChange={(choices) => onChange({ choices })}
      />
      <LocalizedTextField
        field="targetCaption"
        label={t('editor.choice.targetCaption')}
        value={activity.targetCaption}
        readOnly={readOnly}
        onChange={(targetCaption) => onChange({ targetCaption })}
      />
      <section className="flex flex-col gap-2">
        <p>{t('editor.choice.audioLater')}</p>
        <h3 className="font-bold">{t('editor.choice.audioFiles')}</h3>
        {audioFiles.length === 0 ? (
          <p className="text-ink-soft">{t('editor.choice.noAudioFiles')}</p>
        ) : (
          <ul className="list-disc pl-6">
            {audioFiles.map((entry) => (
              <li key={entry.key}>
                {entry.language} · {entry.voiceId}: {entry.file}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
