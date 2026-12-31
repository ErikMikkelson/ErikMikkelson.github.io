import { createGeneratorSync } from 'json-schema-faker';
import { z } from 'zod';
import { EmptySeedError, OverrideTypeMismatchError } from './data-generator-errors.mjs';

const DEFAULT_FAKER_OPTIONS = {
  optionalsProbability: 0.5,
  fixedProbabilities: true,
  refDepthMax: 10,
  refDepthMin: 10,
  requiredOnly: false,
  fillProperties: false,
};

// Fake data that conforms to a zod schema, with only what a test cares about given. Seeded by DATA_GENERATOR_SEED; when
// it is unset a seed is drawn and logged, so DATA_GENERATOR_SEED=<that seed> replays the run. Each instance numbers its
// calls, so a test that makes its own generator gets the same data from one seed whatever ran before it.
/**
 * @typedef {object} DataGeneratorDependencies
 * @property {typeof createGeneratorSync} createGeneratorSync
 * @property {typeof z.toJSONSchema} toJSONSchema
 * @property {() => NodeJS.ProcessEnv} processEnv
 * @property {() => number} random
 * @property {(message: string) => void} log
 */

export class DataGenerator {
  convertedSchemas = new Map();
  globalCounter = 0;
  drawnSeed;

  /** @param {DataGeneratorDependencies} dependencies */
  constructor(dependencies) {
    this.dependencies = dependencies;
  }

  // Read once, on first use, so every value one instance generates comes from the same seed.
  seed() {
    if (this.drawnSeed !== undefined) {
      return this.drawnSeed;
    }

    const envSeed = this.dependencies.processEnv().DATA_GENERATOR_SEED;

    // Set and empty is a mistake that would otherwise read as a seed, so it throws.
    if (envSeed === '') {
      throw new EmptySeedError();
    }

    this.drawnSeed = envSeed ?? String(Math.floor(this.dependencies.random() * 2 ** 32));
    this.dependencies.log(`DATA_GENERATOR_SEED=${this.drawnSeed}`);

    return this.drawnSeed;
  }

  generate(schema, overrides, options) {
    const [result] = this.generateFakes(schema, 1, [overrides], options);

    return result;
  }

  generateMany(schema, count, overrides, options) {
    return this.generateFakes(schema, count, overrides, options);
  }

  // One of the options, seeded as generate is: a value a test needs to be one of a set it does not assert on.
  choice(options, { seed = this.seed() } = {}) {
    const counter = this.globalCounter++;
    const index = this.dependencies
      .createGeneratorSync({ seed: this.calculateNumericalSeed(`${seed}choice${counter}`) })
      .generate({ type: 'integer', minimum: 0, maximum: options.length - 1 });

    return options[index];
  }

  generateFakes(schema, count, manyOverrides, options) {
    const { seed, ...callOptions } = { seed: this.seed(), ...options };
    const jsonSchema = this.jsonSchemaFor(schema);
    const counter = this.globalCounter++;
    const generator = this.dependencies.createGeneratorSync({
      ...DEFAULT_FAKER_OPTIONS,
      ...callOptions,
      seed: this.calculateNumericalSeed(`${seed}${this.getSchemaId(jsonSchema)}${counter}`),
    });
    const result = [];

    for (let index = 0; index < count; ++index) {
      result.push(this.applyOverrides(generator.generate(jsonSchema), manyOverrides?.[index]));
    }

    return result;
  }

  jsonSchemaFor(schema) {
    const convertedSchema = this.convertedSchemas.get(schema);

    if (convertedSchema) {
      return convertedSchema;
    }

    const jsonSchema = this.dependencies.toJSONSchema(schema, { io: 'input' });
    this.convertedSchemas.set(schema, jsonSchema);

    return jsonSchema;
  }

  applyOverrides(generated, overrides) {
    if (overrides === undefined) {
      return generated;
    }

    if (typeof generated !== typeof overrides) {
      throw new OverrideTypeMismatchError(typeof generated, typeof overrides);
    }

    return this.mergeValue(generated, overrides);
  }

  getSchemaId(schema) {
    const schemaId = schema.title ?? schema.description ?? schema.$id;
    const isNamed = typeof schemaId === 'string' && schemaId !== '';

    if (isNamed) {
      return schemaId;
    }

    return `schema-${JSON.stringify(schema)}`;
  }

  calculateNumericalSeed(text) {
    let hash = 0;

    for (let index = 0; index < text.length; index++) {
      hash = (hash << 5) - hash + text.charCodeAt(index);
      hash |= 0;
    }

    // Texts that differ in their last character (consecutive call counters) hash to adjacent integers, whose faker
    // streams are the same stream shifted by one value: the murmur3 finalizer spreads them apart.
    hash ^= hash >>> 16;
    hash = Math.imul(hash, 0x85ebca6b);
    hash ^= hash >>> 13;
    hash = Math.imul(hash, 0xc2b2ae35);
    hash ^= hash >>> 16;

    return hash | 0;
  }

  isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  mergeDeep(base, overrides) {
    const merged = { ...base };

    for (const key of Object.keys(overrides)) {
      merged[key] = this.mergeValue(base[key], overrides[key]);
    }

    return merged;
  }

  mergeValue(baseValue, overrideValue) {
    const areBothObjects = this.isPlainObject(baseValue) && this.isPlainObject(overrideValue);

    if (areBothObjects) {
      return this.mergeDeep(baseValue, overrideValue);
    }

    return overrideValue;
  }
}

/** @type {DataGeneratorDependencies} */
export const defaultDataGeneratorDependencies = {
  createGeneratorSync,
  toJSONSchema: z.toJSONSchema,
  processEnv: () => ({ ...process.env }),
  random: Math.random,
  log: console.log,
};
