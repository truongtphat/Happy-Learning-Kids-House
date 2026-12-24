import type { MultiChoiceActivity } from '@dreamylearn/lesson-schema';

import type { ActivityFormProps } from '../../activity-forms';
import { ChoiceListEditor } from './ChoiceListEditor';

interface MultiChoiceFormProps {
  activity: MultiChoiceActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

export function MultiChoiceForm({ activity, readOnly, onChange }: MultiChoiceFormProps) {
  return (
    <ChoiceListEditor
      several
      choices={activity.choices}
      readOnly={readOnly}
      onChange={(choices) => onChange({ choices })}
    />
  );
}
