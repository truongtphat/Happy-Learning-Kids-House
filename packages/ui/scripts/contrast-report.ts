import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { readThemeColors } from '../src/contrast/contrast';
import { checkContrast, type ContrastResult } from '../src/contrast/contrast-pairs';

const themeCss = readFileSync(fileURLToPath(new URL('../src/theme.css', import.meta.url)), 'utf8');
const results = checkContrast(readThemeColors(themeCss));

function formatRow(result: ContrastResult): string {
  const outcome = result.passes ? 'PASS' : 'FAIL';
  return `| ${result.foreground} | ${result.background} | ${result.ratio.toFixed(2)} | ${result.minimum} | ${outcome} |`;
}

const failures = results.filter((result) => !result.passes).length;
console.log('| Foreground | Background | Ratio | Minimum | Result |');
console.log('| --- | --- | --- | --- | --- |');
results.forEach((result) => console.log(formatRow(result)));
console.log(failures === 0 ? `All ${results.length} pairs pass` : `${failures} pairs fail`);
process.exitCode = failures === 0 ? 0 : 1;
