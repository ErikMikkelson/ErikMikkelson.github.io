import { test } from 'vitest';
import { DataGenerator, defaultDataGeneratorDependencies } from './data-generator.mjs';

// vitest's `it` with a fresh `data` generator per test: a test asks for it by name, `it('…', ({ data }) => …)`.
export const it = test.extend('data', () => new DataGenerator(defaultDataGeneratorDependencies));
