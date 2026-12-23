/** Colors a gray layer: multiplied by the color, then cut out by its own shape again. */
export function tintLayer(
  layer: CanvasImageSource,
  color: string,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.drawImage(layer, 0, 0, width, height);
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = color;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(layer, 0, 0, width, height);
  return canvas;
}
