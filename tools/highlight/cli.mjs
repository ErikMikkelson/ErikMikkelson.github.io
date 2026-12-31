#!/usr/bin/env node
import { HighlightError } from './errors.mjs';
import { main } from './highlight.mjs';

try {
  await main(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof HighlightError)) {
    throw error;
  }

  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
