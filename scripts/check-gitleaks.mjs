/* global console, process */
import { spawnSync } from 'node:child_process';

const INSTALL_HELP =
  'gitleaks is required for commits. Install it: winget install gitleaks (Windows) or brew install gitleaks (macOS).';

// Fail closed: a missing scanner must never silently allow secrets through.
const probe = spawnSync('gitleaks', ['version']);
if (probe.error) {
  console.error(INSTALL_HELP);
  process.exit(1);
}

const scan = spawnSync('gitleaks', ['git', '--pre-commit', '--staged', '--redact', '--no-banner'], {
  stdio: 'inherit',
});
process.exit(scan.status ?? 1);
