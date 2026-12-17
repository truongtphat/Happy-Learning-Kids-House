import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

// Usage: node screens.mjs <baseUrl> <outDir> [path ...]
// Screenshots every path at the 4 review widths in EN and VI; prints only problems.
const base = process.argv[2] ?? 'http://localhost:5199';
const out = process.argv[3] ?? 'shots';
const paths = process.argv.slice(4);
mkdirSync(out, { recursive: true });
const sizes = [
  ['375', 375, 812],
  ['820p', 820, 1180],
  ['1180l', 1180, 820],
  ['1366', 1366, 768],
];
const pages = (paths.length ? paths : ['/', '/map', '/island/language', '/lesson/lang-alpha-01']).map(
  (path) => [path.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'root', path],
);
const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const findings = [];
for (const lang of ['en', 'vi']) {
  for (const [sizeName, width, height] of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1300 });
    await context.addInitScript((l) => localStorage.setItem('dreamylearn.language', l), lang);
    const page = await context.newPage();
    for (const [name, path] of pages) {
      await page.goto(base + path, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      const file = `${out}/${lang}-${sizeName}-${name}.png`;
      await page.screenshot({ path: file, fullPage: true });
      const report = await page.evaluate(() => {
        const overflowX = document.documentElement.scrollWidth > window.innerWidth;
        const small = [];
        for (const el of document.querySelectorAll('button, a, [role="button"], input, select')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0) continue;
          if (r.width < 56 || r.height < 56)
            small.push(`${el.tagName} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        const clipped = [];
        for (const el of document.querySelectorAll('h1,h2,h3,p,span,button,a')) {
          if (el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible')
            clipped.push(`${el.tagName} "${el.textContent.trim().slice(0, 30)}"`);
        }
        const fontSizes = [...document.querySelectorAll('p, button, a, span, li')]
          .filter((e) => e.textContent.trim() && e.children.length === 0)
          .map((e) => [parseFloat(getComputedStyle(e).fontSize), e.textContent.trim().slice(0, 25)])
          .filter(([s]) => s < 20);
        return { overflowX, small, clipped, smallText: fontSizes.map(([s, t]) => `${s}px "${t}"`) };
      });
      const issues = [];
      if (report.overflowX) issues.push('horizontal overflow');
      if (report.small.length) issues.push('small targets: ' + report.small.join('; '));
      if (report.clipped.length) issues.push('clipped: ' + report.clipped.join('; '));
      if (report.smallText.length) issues.push('text <20px: ' + report.smallText.join('; '));
      findings.push(`${lang} ${sizeName} ${name}: ${issues.length ? issues.join(' | ') : 'ok'}`);
    }
    await context.close();
  }
}
await browser.close();
writeFileSync(`${out}/findings.txt`, findings.join('\n'));
const problems = findings.filter((line) => !line.endsWith(': ok'));
console.log(problems.length ? problems.join('\n') : `OK: ${findings.length} screens`);
process.exitCode = problems.length ? 1 : 0;
