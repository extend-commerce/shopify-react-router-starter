// Runs before `pnpm dev`. Each check fails with the one command that fixes it, so a person or an
// agent never has to guess what to do next.
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];

// .dev.vars makes wrangler ignore the Shopify CLI and load this file instead.
const devVarsFiles = readdirSync(root).filter(
  name => name === '.dev.vars' || name.startsWith('.dev.vars.'),
);
if (devVarsFiles.length > 0) {
  problems.push(
    `${devVarsFiles.join(', ')} is present. Wrangler would ignore the Shopify CLI and .env. Move those values into .env and delete the file.`,
  );
}

// Without this file the Shopify CLI offers to link a deployed app, which can overwrite its config.
if (!existsSync(join(root, 'shopify.app.development.toml'))) {
  problems.push(
    'You have no dev app yet. Run ./scripts/setup.sh in your own terminal and choose 1, which links your own dev app. Do not link the staging or production app.',
  );
}

if (problems.length > 0) {
  console.error(`Refusing to start:\n${problems.map(problem => `- ${problem}`).join('\n')}`);
  process.exit(1);
}
