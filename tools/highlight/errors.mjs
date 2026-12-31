export class HighlightError extends Error {
  constructor(message, data, options) {
    super(message, options);
    this.errorType = this.constructor.name;
    this.data = data;
  }
}

export class InvalidArgumentsError extends HighlightError {
  constructor(issues, options) {
    const details = issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');

    super(`Invalid arguments: ${details}`, { issues }, options);
  }
}

export class UnknownFlagError extends HighlightError {
  constructor(options) {
    super(`${options.cause.message}. Run with --help for the usage.`, {}, options);
  }
}

export class NoPagesError extends HighlightError {
  constructor(site) {
    super(`No pages in ${site}`, { site });
  }
}

export class ReadFileError extends HighlightError {
  constructor(path, options) {
    super(`Cannot read ${path}`, { path }, options);
  }
}

export class WriteFileError extends HighlightError {
  constructor(path, options) {
    super(`Cannot write ${path}`, { path }, options);
  }
}

export class HighlightCodeError extends HighlightError {
  constructor(language, options) {
    super(`Cannot highlight a ${language} code block: ${options.cause.message}`, { language }, options);
  }
}
