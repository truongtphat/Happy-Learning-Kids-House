import type { TapChoiceActivity } from '@dreamylearn/lesson-schema';

import type { ActivityFormProps } from '../../activity-forms';
import { ChoiceListEditor } from './ChoiceListEditor';

interface TapChoiceFormProps {
  activity: TapChoiceActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

export function TapChoiceForm({ activity, readOnly, onChange }: TapChoiceFormProps) {
  return (
    <ChoiceListEditor
      choices={activity.choices}
      readOnly={readOnly}
      onChange={(choices) => onChange({ choices })}
    />
  );
}
