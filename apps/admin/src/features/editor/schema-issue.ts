export interface SchemaIssue {
  path: string;
  message: string;
  activityIndex?: number;
}

// The schema reports "path: message"; a path never contains ": ", so the first separator is the split point.
export function parseIssue(line: string): SchemaIssue {
  const separator = line.indexOf(': ');
  const path = line.slice(0, separator);
  const message = line.slice(separator + 2);
  const activityMatch = /^activities\.(\d+)/.exec(path);
  return {
    path,
    message,
    activityIndex: activityMatch ? Number(activityMatch[1]) : undefined,
  };
}
