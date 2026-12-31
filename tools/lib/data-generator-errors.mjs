export class DataGeneratorError extends Error {
  constructor(message, data, options) {
    super(message, options);
    this.errorType = this.constructor.name;
    this.data = data;
  }
}

export class EmptySeedError extends DataGeneratorError {
  constructor() {
    super('DATA_GENERATOR_SEED is set and empty: unset it to draw a seed, or give it a seed to replay', {});
  }
}

export class OverrideTypeMismatchError extends DataGeneratorError {
  constructor(generatedType, overridesType) {
    super(
      `Generated data and overrides must be of the same type. Generated: ${generatedType}, Overrides: ${overridesType}`,
      { generatedType, overridesType },
    );
  }
}
