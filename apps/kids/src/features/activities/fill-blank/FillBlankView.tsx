import type { FillBlankActivity, FillBlankAnswer } from '@dreamylearn/lesson-schema';

import type { ActivityViewProps } from '../../lesson-player/template';
import { NumberBlankView } from './NumberBlankView';
import { TileBlanksView } from './TileBlanksView';

export function FillBlankView(props: ActivityViewProps<FillBlankActivity, FillBlankAnswer>) {
  return props.activity.input === 'number' ? (
    <NumberBlankView {...props} />
  ) : (
    <TileBlanksView {...props} />
  );
}
