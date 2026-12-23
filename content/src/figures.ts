/** Lesson pictures that must be exact are drawn from their name: "fig-clock-3" is a clock at 3. */
const SIZE = 512;
const INK = '#2F3437';
const BLUE = '#7FA6C4';
const SAND = '#D2B26E';
const LIGHT_SAND = '#EAD9B0';
const DARK_SAND = '#B8975A';
const CARD = '#FFFDF9';
const RED = '#CF9E91';
const GREEN = '#8FB48D';
const OUTLINE = `stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`;

const FIGURE_FILE = /^fig-([a-z]+)-([a-z0-9-]+)\.webp$/;

type Draw = (detail: string) => string | undefined;

const FLAT_SHAPES: Record<string, string> = {
  circle: `<circle cx="256" cy="256" r="190" fill="${BLUE}" ${OUTLINE}/>`,
  square: `<rect x="86" y="86" width="340" height="340" fill="${BLUE}" ${OUTLINE}/>`,
  triangle: `<path d="M256 70 L456 420 H56 Z" fill="${BLUE}" ${OUTLINE}/>`,
  rectangle: `<rect x="36" y="146" width="440" height="220" fill="${BLUE}" ${OUTLINE}/>`,
};

const JOINED_SHAPES: Record<string, string> = {
  'two-triangles': `<rect x="86" y="86" width="340" height="340" fill="${BLUE}" ${OUTLINE}/><path d="M86 86 L426 426" ${OUTLINE}/>`,
  'two-squares': `<rect x="36" y="146" width="440" height="220" fill="${BLUE}" ${OUTLINE}/><path d="M256 146 V366" ${OUTLINE}/>`,
  house: `<rect x="116" y="226" width="280" height="230" fill="${SAND}" ${OUTLINE}/><path d="M256 50 L436 226 H76 Z" fill="${BLUE}" ${OUTLINE}/>`,
  'ice-cream': `<circle cx="256" cy="160" r="110" fill="${RED}" ${OUTLINE}/><path d="M146 200 H366 L256 470 Z" fill="${SAND}" ${OUTLINE}/>`,
};

function box(x: number, y: number, width: number, height: number, depth: number): string {
  const right = x + width;
  const bottom = y + height;
  return `<path d="M${x} ${y} l${depth} ${-depth} h${width} l${-depth} ${depth} Z" fill="${LIGHT_SAND}" ${OUTLINE}/>
    <path d="M${right} ${y} l${depth} ${-depth} V${bottom - depth} L${right} ${bottom} Z" fill="${DARK_SAND}" ${OUTLINE}/>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${SAND}" ${OUTLINE}/>`;
}

const SOLIDS: Record<string, string> = {
  cube: box(76, 176, 260, 260, 100),
  box: box(30, 216, 360, 170, 90),
  ball: `<circle cx="256" cy="256" r="180" fill="${SAND}" ${OUTLINE}/><path d="M136 176 Q190 100 280 116" fill="none" stroke="${LIGHT_SAND}" stroke-width="24" stroke-linecap="round"/>`,
};

const ball = (x: number, y: number) =>
  `<circle cx="${x}" cy="${y}" r="58" fill="${BLUE}" ${OUTLINE}/>`;
const crate = (x: number, y: number) => box(x, y, 130, 130, 44);
const table = `<path d="M96 236 H416 V276 H96 Z" fill="${SAND}" ${OUTLINE}/><path d="M126 276 V456 M386 276 V456" ${OUTLINE}/>`;

const PLACES: Record<string, string> = {
  above: table + ball(256, 174),
  below: table + ball(256, 394),
  left: crate(290, 220) + ball(130, 292),
  right: crate(60, 220) + ball(370, 292),
  front: crate(180, 170) + ball(236, 330),
  behind: ball(300, 126) + crate(180, 190),
  between: crate(16, 220) + crate(324, 220) + ball(256, 292),
};

function numberIn(detail: string, min: number, max: number): number | undefined {
  const value = Number(detail);
  return Number.isInteger(value) && value >= min && value <= max ? value : undefined;
}

/** Tens as bars of ten, ones as single blocks. */
function drawBlocks(detail: string): string | undefined {
  const value = numberIn(detail, 1, 99);
  if (value === undefined) return undefined;
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const onesColumns = Math.ceil(ones / 5);
  const gap = 8;
  // Larger blocks where they fit: they are counted on a small phone.
  const cell = tens + onesColumns <= 8 ? 48 : 36;
  const width =
    tens * (cell + gap) + (onesColumns > 0 ? onesColumns * (cell + gap) + gap : 0) - gap;
  const left = (SIZE - width) / 2;
  const top = (SIZE - cell * 10) / 2;
  const block = (x: number, y: number, fill: string) =>
    `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${fill}" stroke="${INK}" stroke-width="4"/>`;
  const bars = Array.from({ length: tens }, (_, ten) =>
    Array.from({ length: 10 }, (_, row) =>
      block(left + ten * (cell + gap), top + row * cell, BLUE),
    ).join(''),
  );
  const singlesLeft = left + tens * (cell + gap) + (tens > 0 ? gap : 0);
  const singles = Array.from({ length: ones }, (_, one) =>
    block(
      singlesLeft + Math.floor(one / 5) * (cell + gap),
      top + 9 * cell - (one % 5) * (cell + gap),
      SAND,
    ),
  );
  return [...bars, ...singles].join('');
}

function pencil(x: number, y: number, length: number, thickness: number): string {
  const tip = thickness;
  const middle = y + thickness / 2;
  return `<rect x="${x}" y="${y}" width="${length - tip}" height="${thickness}" fill="${GREEN}" ${OUTLINE}/>
    <path d="M${x + length - tip} ${y} L${x + length} ${middle} L${x + length - tip} ${y + thickness} Z" fill="${LIGHT_SAND}" ${OUTLINE}/>`;
}

const CENTIMETRE = 76;
const RULER_LENGTH = 6;

function drawPencil(detail: string): string | undefined {
  const length = numberIn(detail, 2, 10);
  return length === undefined ? undefined : pencil(36, 206, length * 44, 100);
}

/** A pencil that starts at 0 on a short ruler, so the numbers stay readable. */
function drawRuler(detail: string): string | undefined {
  const length = numberIn(detail, 2, RULER_LENGTH);
  if (length === undefined) return undefined;
  const zero = 28;
  const marks = Array.from({ length: RULER_LENGTH + 1 }, (_, mark) => {
    const x = zero + mark * CENTIMETRE;
    return `<path d="M${x} 270 v34" stroke="${INK}" stroke-width="5"/><text x="${x}" y="376" text-anchor="middle" font-size="66">${mark}</text>`;
  });
  return `${pencil(zero, 150, length * CENTIMETRE, 90)}
    <rect x="4" y="268" width="504" height="130" rx="8" fill="${LIGHT_SAND}" stroke="${INK}" stroke-width="6"/>${marks.join('')}`;
}

function drawClock(detail: string): string | undefined {
  const hour = numberIn(detail, 1, 12);
  if (hour === undefined) return undefined;
  const at = (clockHour: number, radius: number) => {
    const angle = (clockHour * Math.PI) / 6;
    return [256 + radius * Math.sin(angle), 256 - radius * Math.cos(angle)] as const;
  };
  const numbers = Array.from({ length: 12 }, (_, index) => {
    const [x, y] = at(index + 1, 186);
    return `<text x="${x.toFixed(1)}" y="${(y + 21).toFixed(1)}" text-anchor="middle" font-size="62">${index + 1}</text>`;
  });
  const [x, y] = at(hour, 92);
  return `<circle cx="256" cy="256" r="246" fill="${CARD}" stroke="${BLUE}" stroke-width="12"/>${numbers.join('')}
    <path d="M256 256 V112" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <path d="M256 256 L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>
    <circle cx="256" cy="256" r="16" fill="${INK}"/>`;
}

/** A plate seen from above with 0 to 5 round biscuits. */
function drawPlate(detail: string): string | undefined {
  const count = numberIn(detail, 0, 5);
  if (count === undefined) return undefined;
  const radius = count < 2 ? 0 : 88;
  const biscuits = Array.from({ length: count }, (_, index) => {
    const angle = (index * 2 * Math.PI) / count;
    const x = (256 + radius * Math.sin(angle)).toFixed(1);
    const y = (256 - radius * Math.cos(angle)).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="42" fill="${SAND}" stroke="${INK}" stroke-width="6"/>`;
  });
  return `<circle cx="256" cy="256" r="230" fill="${CARD}" ${OUTLINE}/><circle cx="256" cy="256" r="172" fill="none" stroke="${BLUE}" stroke-width="8"/>${biscuits.join('')}`;
}

const DRAWINGS: Record<string, Draw> = {
  shape: (detail) =>
    detail.endsWith('-turned')
      ? turn(FLAT_SHAPES[detail.slice(0, -'-turned'.length)])
      : FLAT_SHAPES[detail],
  joined: (detail) => JOINED_SHAPES[detail],
  solid: (detail) => SOLIDS[detail],
  place: (detail) => PLACES[detail],
  blocks: drawBlocks,
  pencil: drawPencil,
  ruler: drawRuler,
  clock: drawClock,
  plate: drawPlate,
};

function turn(shape: string | undefined): string | undefined {
  return shape && `<g transform="rotate(25 256 256) translate(51 51) scale(0.8)">${shape}</g>`;
}

export function isFigure(fileName: string): boolean {
  return fileName.startsWith('fig-');
}

/** Throws on a name nothing can be drawn for, so a typing mistake never becomes a missing picture. */
export function figureSvg(fileName: string): string {
  const [, kind, detail] = FIGURE_FILE.exec(fileName) ?? [];
  const drawing = kind && detail ? DRAWINGS[kind]?.(detail) : undefined;
  if (!drawing) throw new Error(`Unknown figure "${fileName}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" font-family="Nunito, Arial, sans-serif" font-weight="700" fill="${INK}">${drawing}</svg>`;
}
