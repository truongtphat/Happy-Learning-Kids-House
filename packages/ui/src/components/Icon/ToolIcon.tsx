import { IconFrame, type IconFrameProps } from './IconFrame';
import { TOOL_ICON_PATHS, type ToolIconName } from './tool-icon-paths';

export type ToolIconProps = Omit<IconFrameProps, 'name' | 'children'> & { name: ToolIconName };

/** Icons for the Studio. Kept apart from `Icon` so the kids app does not download them. */
export function ToolIcon({ name, ...frame }: ToolIconProps) {
  return (
    <IconFrame name={name} {...frame}>
      {TOOL_ICON_PATHS[name]}
    </IconFrame>
  );
}
