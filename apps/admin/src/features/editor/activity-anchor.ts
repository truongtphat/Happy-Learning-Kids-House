// DOM id of an activity card, so the validation panel can move focus to it.
export function activityAnchorId(activityId: string): string {
  return `editor-activity-${activityId}`;
}
