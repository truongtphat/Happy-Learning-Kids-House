type SceneBackdropProps = { src: string | undefined };

/** Cropped at the sides, never at the ground, so feet stand on it on every screen. */
export function SceneBackdrop({ src }: SceneBackdropProps) {
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      onError={(event) => (event.currentTarget.hidden = true)}
      className="pointer-events-none absolute inset-0 size-full select-none object-cover object-bottom"
    />
  );
}
