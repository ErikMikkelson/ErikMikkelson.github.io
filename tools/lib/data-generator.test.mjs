import { z } from 'zod';
import { DataGenerator, defaultDataGeneratorDependencies } from './data-generator.mjs';
import { EmptySeedError, OverrideTypeMismatchError } from './data-generator-errors.mjs';
import { it } from './test-fixtures.mjs';

const mockRowSchema = z
  .object({
    id: z.string().min(1),
    kind: z.enum(['open', 'closed']),
    nested: z.object({ text: z.string() }),
  })
  .meta({ description: 'A row.' });

const createTestGenerator = (env, random = Math.random, log = vi.fn()) =>
  new DataGenerator({ ...defaultDataGeneratorDependencies, processEnv: () => env, random, log });

describe('DataGenerator', () => {
  describe('generate', () => {
    it('should generate a value the schema accepts', ({ data }) => {
      const result = data.generate(mockRowSchema);

      expect(mockRowSchema.parse(result)).toEqual(result);
    });

    it('should keep the overrides, merged at any depth', ({ data }) => {
      const result = data.generate(mockRowSchema, { kind: 'closed', nested: { text: 'said' } });

      expect(result.kind).toBe('closed');
      expect(result.nested.text).toBe('said');
      expect(result.id).toBeTypeOf('string');
    });

    it('should fail when an override is not of the generated type', ({ data }) => {
      expect(() => data.generate(z.string(), { text: 'an object' })).toThrow(OverrideTypeMismatchError);
    });
  });

  describe('generateMany', () => {
    it('should generate the count asked for, each with its own overrides', ({ data }) => {
      const result = data.generateMany(mockRowSchema, 3, [{ id: 'first' }, undefined, { id: 'third' }]);

      expect(result.map((fake) => mockRowSchema.parse(fake))).toHaveLength(3);
      expect(result[0].id).toBe('first');
      expect(result[2].id).toBe('third');
    });
  });

  describe('choice', () => {
    it('should pick one of the options', ({ data }) => {
      expect(['open', 'closed']).toContain(data.choice(['open', 'closed']));
    });
  });

  describe('constructor', () => {
    it('should only keep its dependencies', () => {
      const mockDependencies = {
        createGeneratorSync: vi.fn(),
        toJSONSchema: vi.fn(),
        processEnv: vi.fn(),
        random: vi.fn(),
        log: vi.fn(),
      };

      new DataGenerator(mockDependencies);

      Object.values(mockDependencies).forEach((mockDependency) => {
        expect(mockDependency).not.toHaveBeenCalled();
      });
    });
  });

  describe('DATA_GENERATOR_SEED unset', () => {
    it('should draw its seed from the injected random', () => {
      const mockRandom = vi.fn(() => 0.5);

      createTestGenerator({}, mockRandom).seed();

      expect(mockRandom).toHaveBeenCalled();
    });
  });

  describe('log', () => {
    it('should log the seed it was given once', () => {
      const mockLog = vi.fn();
      const testGenerator = createTestGenerator({ DATA_GENERATOR_SEED: 'repeatable' }, Math.random, mockLog);

      testGenerator.generate(mockRowSchema);
      testGenerator.generate(mockRowSchema);

      expect(mockLog).toHaveBeenCalledOnce();
    });

    it('should log the seed it drew once', () => {
      const mockLog = vi.fn();
      const testGenerator = createTestGenerator({}, Math.random, mockLog);

      testGenerator.generate(mockRowSchema);
      testGenerator.generate(mockRowSchema);

      expect(mockLog).toHaveBeenCalledOnce();
    });
  });

  describe('DATA_GENERATOR_SEED set and empty', () => {
    it('should fail on first use', () => {
      expect(() => createTestGenerator({ DATA_GENERATOR_SEED: '' }).generate(mockRowSchema)).toThrow(EmptySeedError);
    });
  });

  describe('consecutive calls', () => {
    it.each(['repeatable', '1', '2', '3'])('should give each call its own value at seed %s', (seed) => {
      const testGenerator = createTestGenerator({ DATA_GENERATOR_SEED: seed });

      const result = [...testGenerator.generateMany(mockRowSchema, 2), testGenerator.generate(mockRowSchema)];

      expect(new Set(result.map((row) => row.id)).size).toBe(3);
    });
  });

  describe('counter', () => {
    it('should advance on every generate, seeded or not', () => {
      const testGenerator = createTestGenerator({});
      testGenerator.generate(mockRowSchema);
      const expectedFreshRow = createTestGenerator({}).generate(mockRowSchema, {}, { seed: 'repeatable' });

      const result = testGenerator.generate(mockRowSchema, {}, { seed: 'repeatable' });

      expect(result).not.toEqual(expectedFreshRow);
    });

    it('should advance on every choice, seeded or not', () => {
      const testGenerator = createTestGenerator({});
      testGenerator.choice(['open', 'closed']);
      const expectedFreshRow = createTestGenerator({}).generate(mockRowSchema, {}, { seed: 'repeatable' });

      const result = testGenerator.generate(mockRowSchema, {}, { seed: 'repeatable' });

      expect(result).not.toEqual(expectedFreshRow);
    });
  });

  describe('DATA_GENERATOR_SEED read once', () => {
    it('should not follow the environment after its first use', () => {
      const mockEnv = { DATA_GENERATOR_SEED: 'repeatable' };
      const testGenerator = createTestGenerator(mockEnv);
      testGenerator.seed();
      mockEnv.DATA_GENERATOR_SEED = 'changed';

      const result = testGenerator.seed();

      expect(result).toBe('repeatable');
    });
  });

  describe('DATA_GENERATOR_SEED set', () => {
    const createSeededTestGenerator = () => createTestGenerator({ DATA_GENERATOR_SEED: 'repeatable' });

    it('should replay generate across instances, whatever ran before', ({ data }) => {
      data.generate(mockRowSchema);
      const testGenerator = createSeededTestGenerator();
      const expectedRow = createSeededTestGenerator().generate(mockRowSchema);

      const result = [testGenerator.generate(mockRowSchema), testGenerator.generate(mockRowSchema)];

      expect(result[1]).not.toEqual(result[0]);
      expect(result[0]).toEqual(expectedRow);
    });

    it('should replay generate for a schema with no title, description or $id', () => {
      const mockUntitledSchema = z.object({ id: z.string().min(1), count: z.number() });
      const expectedRow = createSeededTestGenerator().generate(mockUntitledSchema);

      const result = createSeededTestGenerator().generate(mockUntitledSchema);

      expect(result).toEqual(expectedRow);
    });

    it('should replay choice across instances', () => {
      const mockOptions = Array.from({ length: 100 }, (_, index) => index);
      const expectedChoice = createSeededTestGenerator().choice(mockOptions);

      const result = createSeededTestGenerator().choice(mockOptions);

      expect(result).toBe(expectedChoice);
    });
  });
});
