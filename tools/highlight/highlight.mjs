import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { codeToHtml } from 'shiki';
import {
  HighlightCodeError,
  InvalidArgumentsError,
  NoPagesError,
  ReadFileError,
  UnknownFlagError,
  WriteFileError,
} from './errors.mjs';
import { ARG_KEYS, ARG_OPTIONS, ArgsSchema, CODE_BLOCK, OptionsSchema, PAGES_GLOB, THEME, USAGE } from './schemas.mjs';

/**
 * @typedef {object} HighlightDependencies
 * @property {typeof globSync} globSync
 * @property {typeof readFileSync} readFileSync
 * @property {typeof writeFileSync} writeFileSync
 * @property {typeof codeToHtml} codeToHtml
 * @property {(text: string) => boolean} write
 */

export class Highlight {
  /** @param {HighlightDependencies} dependencies */
  constructor(dependencies) {
    this.dependencies = dependencies;
  }

  async execute(args) {
    const options = this.validateAndConstrainOptions(args);
    const pages = this.findPages(options.site);

    for (const page of pages) {
      const html = this.readText(page);
      const highlighted = await this.highlightPage(html);

      this.writeText(page, highlighted);
    }

    const summary = `Highlighted the code in ${pages.length} pages\n`;
    this.dependencies.write(summary);

    return summary;
  }

  validateAndConstrainOptions(args) {
    const parsedArgs = ArgsSchema.safeParse(args);

    if (!parsedArgs.success) {
      throw new InvalidArgumentsError(parsedArgs.error.issues, { cause: parsedArgs.error });
    }

    const parsed = OptionsSchema.safeParse(parsedArgs.data);

    if (!parsed.success) {
      throw new InvalidArgumentsError(parsed.error.issues, { cause: parsed.error });
    }

    return parsed.data;
  }

  findPages(site) {
    const pages = this.dependencies.globSync(PAGES_GLOB, { cwd: site });

    if (pages.length === 0) {
      throw new NoPagesError(site);
    }

    return pages.map((page) => join(site, page));
  }

  async highlightPage(html) {
    const blocks = [...html.matchAll(CODE_BLOCK)];
    const highlighted = await Promise.all(
      blocks.map(([, language, escaped]) => this.highlightCode(language, this.unescape(escaped))),
    );

    return html.replace(CODE_BLOCK, () => highlighted.shift());
  }

  async highlightCode(language, code) {
    try {
      return await this.dependencies.codeToHtml(code, { lang: language, theme: THEME });
    } catch (error) {
      throw new HighlightCodeError(language, { cause: error });
    }
  }

  unescape(escaped) {
    return escaped
      .replace(/\n$/, '')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&amp;', '&');
  }

  readText(path) {
    try {
      return this.dependencies.readFileSync(path, 'utf8');
    } catch (error) {
      throw new ReadFileError(path, { cause: error });
    }
  }

  writeText(path, text) {
    try {
      this.dependencies.writeFileSync(path, text);
    } catch (error) {
      throw new WriteFileError(path, { cause: error });
    }
  }
}

/** @type {HighlightDependencies} */
const defaultHighlightDependencies = {
  globSync,
  readFileSync,
  writeFileSync,
  codeToHtml,
  write: (text) => process.stdout.write(text),
};

export const highlightInstance = new Highlight(defaultHighlightDependencies);

export const main = async (argv) => {
  let values;

  try {
    ({ values } = parseArgs({ args: argv, options: ARG_OPTIONS }));
  } catch (error) {
    throw new UnknownFlagError({ cause: error });
  }

  if (values.help) {
    process.stdout.write(USAGE);

    return USAGE;
  }

  const args = Object.fromEntries(Object.entries(values).map(([flag, value]) => [ARG_KEYS[flag], value]));

  return highlightInstance.execute(args);
};
