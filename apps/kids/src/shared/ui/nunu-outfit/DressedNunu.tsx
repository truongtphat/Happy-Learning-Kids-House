import { useLayoutEffect, useRef } from 'react';

import { NUNU_POSES, poseUrl } from '../nunu';
import type { NunuPictureProps } from '../NunuPicture';
import { HeadItem } from './HeadItem';
import { tintLayer } from './tint-layer';
import { useDressedPose } from './use-dressed-pose';

type DressedNunuProps = NunuPictureProps & Required<Pick<NunuPictureProps, 'outfit'>>;

const LAYER_CLASSES = 'absolute inset-0 size-full object-contain object-bottom';

export default function DressedNunu({ pose, label, outfit, className = '' }: DressedNunuProps) {
  const dressed = useDressedPose(pose, outfit);
  const { width, height, eyes } = NUNU_POSES[dressed.pose];
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width; // also clears it
    canvas.height = height;
    const context = canvas.getContext('2d');
    for (const { picture, color } of dressed.layers) {
      context?.drawImage(tintLayer(picture, color, width, height), 0, 0);
    }
  }, [dressed, width, height]);

  return (
    <span
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      className={`relative block shrink-0 ${dressed.ready ? '' : 'opacity-0'} ${className}`}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <img src={poseUrl(dressed.pose)} alt="" decoding="sync" className={LAYER_CLASSES} />
      <canvas ref={canvasRef} className={LAYER_CLASSES} />
      {eyes ? <HeadItem item={outfit.head} eyes={eyes} width={width} height={height} /> : null}
    </span>
  );
}
