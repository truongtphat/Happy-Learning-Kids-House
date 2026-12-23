import { ICON_PATHS, type IconName } from './icon-paths';
import { IconFrame, type IconFrameProps } from './IconFrame';

export type IconProps = Omit<IconFrameProps, 'name' | 'children'> & { name: IconName };

/** Decorative: the text or label next to it carries the meaning. */
export function Icon({ name, ...frame }: IconProps) {
  return (
    <IconFrame name={name} {...frame}>
      {ICON_PATHS[name]}
    </IconFrame>
  );
}
