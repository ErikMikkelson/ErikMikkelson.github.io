import { z } from 'zod';

export const PAGES_GLOB = '**/*.html';

export const CODE_BLOCK = /<pre><code class="language-([^"]+)">([\s\S]*?)<\/code><\/pre>/g;

export const THEME = {
  name: 'blog',
  type: 'light',
  bg: 'var(--surface-2)',
  fg: 'var(--text-1)',
  settings: [
    {
      scope: ['punctuation', 'meta.brace', 'keyword.operator', 'meta.diff.range'],
      settings: { foreground: 'var(--text-2)' },
    },
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { foreground: 'var(--text-2)', fontStyle: 'italic' },
    },
    {
      scope: [
        'keyword',
        'storage',
        'entity.name.tag',
        'keyword.operator.new',
        'keyword.operator.expression',
        'keyword.operator.logical.python',
        'keyword.operator.wordlike',
      ],
      settings: { foreground: 'var(--code-keyword)' },
    },
    {
      scope: ['string', 'punctuation.definition.string', 'markup.inserted', 'punctuation.definition.inserted'],
      settings: { foreground: 'var(--code-string)' },
    },
    {
      scope: ['constant.numeric', 'constant.language', 'constant.other', 'support.constant', 'keyword.other.unit'],
      settings: { foreground: 'var(--code-number)' },
    },
    {
      scope: [
        'entity.name.function',
        'support.function',
        'meta.function-call.generic',
        'entity.other.attribute-name',
        'support.type.property-name',
        'punctuation.support.type.property-name',
        'entity.name.tag.yaml',
      ],
      settings: { foreground: 'var(--code-name)' },
    },
    {
      scope: [
        'entity.name.type',
        'entity.name.class',
        'entity.name.namespace',
        'entity.other.inherited-class',
        'entity.other.attribute-name.class.css',
        'support.type',
        'support.class',
        'storage.type.boolean.go',
        'storage.type.error.go',
        'storage.type.numeric.go',
        'storage.type.string.go',
        'source.cs keyword.type',
      ],
      settings: { foreground: 'var(--code-type)' },
    },
    {
      scope: ['meta.template.expression', 'meta.interpolation', 'string variable.other', 'string variable.parameter'],
      settings: { foreground: 'var(--text-1)' },
    },
    {
      scope: [
        'constant.character.escape',
        'constant.character.entity',
        'constant.character.format.placeholder',
        'constant.other.placeholder',
        'string.regexp',
        'punctuation.definition.template-expression',
        'variable.language',
        'punctuation.decorator',
        'meta.decorator entity.name.function',
        'entity.name.function.decorator',
        'punctuation.definition.decorator',
        'variable.other.normal.shell',
        'punctuation.definition.variable',
        'entity.other.attribute-name.pseudo-class',
        'markup.deleted',
        'punctuation.definition.deleted',
      ],
      settings: { foreground: 'var(--code-special)' },
    },
  ],
};

export const ARG_OPTIONS = {
  site: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
};

export const ARG_KEYS = { site: 'site' };

export const USAGE = `Usage: highlight --site <directory>

Colours every code block that names its language, in every page of a built site, in place.
  --site  the directory Jekyll built
`;

const TextSchema = z.string().min(1);

export const ArgsSchema = z.strictObject({
  site: TextSchema.optional(),
});

export const OptionsSchema = z.strictObject({
  site: TextSchema,
});
