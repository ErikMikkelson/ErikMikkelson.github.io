import { it } from '../lib/test-fixtures.mjs';
import {
  HighlightCodeError,
  InvalidArgumentsError,
  NoPagesError,
  ReadFileError,
  UnknownFlagError,
  WriteFileError,
} from './errors.mjs';
import { Highlight, highlightInstance, main } from './highlight.mjs';
import { ArgsSchema, OptionsSchema, USAGE } from './schemas.mjs';

const MOCK_SITE = 'mock/site';
const MOCK_PAGE = 'mock/site/page.html';
const MOCK_HTML = '<p>mock</p>';
const MOCK_SUMMARY = 'mock summary';

describe('main', () => {
  it('should delegate to the instance', async () => {
    vi.spyOn(highlightInstance, 'execute').mockResolvedValue(MOCK_SUMMARY);

    const result = await main(['--site', MOCK_SITE]);

    expect(result).toBe(MOCK_SUMMARY);
    expect(highlightInstance.execute).toHaveBeenCalledOnce();
  });

  it('should print the usage for --help and run nothing', async () => {
    vi.spyOn(highlightInstance, 'execute');
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);

    const result = await main(['--help']);

    expect(result).toBe(USAGE);
    expect(highlightInstance.execute).not.toHaveBeenCalled();
  });

  it('should reject an unknown flag by its typed error', async () => {
    await expect(main(['--mock-flag'])).rejects.toThrow(UnknownFlagError);
  });

  test.each(Object.keys(highlightInstance.dependencies))('should define the %s dependency', (name) => {
    expect(highlightInstance.dependencies[name]).toBeDefined();
  });
});

describe('Highlight', () => {
  let mockDependencies;
  let testHighlight;

  beforeEach(() => {
    mockDependencies = {
      globSync: vi.fn(),
      readFileSync: vi.fn(),
      writeFileSync: vi.fn(),
      codeToHtml: vi.fn(),
      write: vi.fn(),
    };
    testHighlight = new Highlight(mockDependencies);

    vi.spyOn(testHighlight, 'execute').mockImplementation(vi.fn());
    vi.spyOn(testHighlight, 'validateAndConstrainOptions').mockImplementation(vi.fn());
    vi.spyOn(testHighlight, 'findPages').mockImplementation(vi.fn());
    vi.spyOn(testHighlight, 'highlightPage').mockImplementation(vi.fn());
    vi.spyOn(testHighlight, 'highlightCode').mockImplementation(vi.fn());
    vi.spyOn(testHighlight, 'unescape').mockImplementation(vi.fn());
    vi.spyOn(testHighlight, 'readText').mockImplementation(vi.fn());
    vi.spyOn(testHighlight, 'writeText').mockImplementation(vi.fn());
  });

  describe('execute', () => {
    beforeEach(() => {
      vi.mocked(testHighlight.execute).mockRestore();
    });

    it('should write every page back and count them', async ({ data }) => {
      vi.mocked(testHighlight.validateAndConstrainOptions).mockReturnValue(data.generate(OptionsSchema));
      vi.mocked(testHighlight.findPages).mockReturnValue([MOCK_PAGE, MOCK_PAGE]);

      const result = await testHighlight.execute(data.generate(ArgsSchema));

      expect(result).toBe('Highlighted the code in 2 pages\n');
      expect(testHighlight.writeText).toHaveBeenCalledTimes(2);
    });

    it('should find nothing when the arguments are invalid', async ({ data }) => {
      vi.mocked(testHighlight.validateAndConstrainOptions).mockImplementation(() => {
        throw new InvalidArgumentsError([]);
      });

      await expect(testHighlight.execute(data.generate(ArgsSchema))).rejects.toThrow(InvalidArgumentsError);
      expect(testHighlight.findPages).not.toHaveBeenCalled();
    });

    it('should read nothing when there are no pages', async ({ data }) => {
      vi.mocked(testHighlight.validateAndConstrainOptions).mockReturnValue(data.generate(OptionsSchema));
      vi.mocked(testHighlight.findPages).mockImplementation(() => {
        throw new NoPagesError(MOCK_SITE);
      });

      await expect(testHighlight.execute(data.generate(ArgsSchema))).rejects.toThrow(NoPagesError);
      expect(testHighlight.readText).not.toHaveBeenCalled();
    });

    it('should highlight nothing when a page cannot be read', async ({ data }) => {
      vi.mocked(testHighlight.validateAndConstrainOptions).mockReturnValue(data.generate(OptionsSchema));
      vi.mocked(testHighlight.findPages).mockReturnValue([MOCK_PAGE]);
      vi.mocked(testHighlight.readText).mockImplementation(() => {
        throw new ReadFileError(MOCK_PAGE);
      });

      await expect(testHighlight.execute(data.generate(ArgsSchema))).rejects.toThrow(ReadFileError);
      expect(testHighlight.highlightPage).not.toHaveBeenCalled();
    });

    it('should write nothing when a page cannot be highlighted', async ({ data }) => {
      vi.mocked(testHighlight.validateAndConstrainOptions).mockReturnValue(data.generate(OptionsSchema));
      vi.mocked(testHighlight.findPages).mockReturnValue([MOCK_PAGE]);
      vi.mocked(testHighlight.highlightPage).mockRejectedValue(
        new HighlightCodeError('mock', { cause: new Error('mock failure') }),
      );

      await expect(testHighlight.execute(data.generate(ArgsSchema))).rejects.toThrow(HighlightCodeError);
      expect(testHighlight.writeText).not.toHaveBeenCalled();
    });

    it('should report nothing when a page cannot be written', async ({ data }) => {
      vi.mocked(testHighlight.validateAndConstrainOptions).mockReturnValue(data.generate(OptionsSchema));
      vi.mocked(testHighlight.findPages).mockReturnValue([MOCK_PAGE]);
      vi.mocked(testHighlight.writeText).mockImplementation(() => {
        throw new WriteFileError(MOCK_PAGE);
      });

      await expect(testHighlight.execute(data.generate(ArgsSchema))).rejects.toThrow(WriteFileError);
      expect(mockDependencies.write).not.toHaveBeenCalled();
    });
  });

  describe('validateAndConstrainOptions', () => {
    beforeEach(() => {
      vi.mocked(testHighlight.validateAndConstrainOptions).mockRestore();
    });

    it('should return the options', () => {
      const result = testHighlight.validateAndConstrainOptions({ site: MOCK_SITE });

      expect(result).toEqual({ site: MOCK_SITE });
    });

    it('should reject arguments outside the schema', () => {
      expect(() => testHighlight.validateAndConstrainOptions({ site: '' })).toThrow(InvalidArgumentsError);
    });

    it('should reject arguments missing the site', () => {
      expect(() => testHighlight.validateAndConstrainOptions({})).toThrow(InvalidArgumentsError);
    });
  });

  describe('findPages', () => {
    beforeEach(() => {
      vi.mocked(testHighlight.findPages).mockRestore();
    });

    it('should return each page under the site', () => {
      mockDependencies.globSync.mockReturnValue(['page.html']);

      const result = testHighlight.findPages(MOCK_SITE);

      expect(result).toEqual([MOCK_PAGE]);
    });

    it('should reject a site with no pages', () => {
      mockDependencies.globSync.mockReturnValue([]);

      expect(() => testHighlight.findPages(MOCK_SITE)).toThrow(NoPagesError);
    });
  });

  describe('highlightPage', () => {
    beforeEach(() => {
      vi.mocked(testHighlight.highlightPage).mockRestore();
    });

    it('should replace each block with its own highlighted code', async () => {
      const mockHtml =
        '<p>a</p><pre><code class="language-go">1</code></pre><p>b</p><pre><code class="language-ts">2</code></pre>';
      vi.mocked(testHighlight.highlightCode).mockResolvedValueOnce('<pre>$1 one</pre>').mockResolvedValueOnce('two');

      const result = await testHighlight.highlightPage(mockHtml);

      expect(result).toBe('<p>a</p><pre>$1 one</pre><p>b</p>two');
    });

    it('should leave a page with no language named as it is', async () => {
      const mockHtml = `${MOCK_HTML}<pre><code>plain</code></pre>`;

      const result = await testHighlight.highlightPage(mockHtml);

      expect(result).toBe(mockHtml);
      expect(testHighlight.highlightCode).not.toHaveBeenCalled();
    });
  });

  describe('highlightCode', () => {
    beforeEach(() => {
      vi.mocked(testHighlight.highlightCode).mockRestore();
    });

    it('should return the highlighted code', async () => {
      mockDependencies.codeToHtml.mockResolvedValue(MOCK_HTML);

      const result = await testHighlight.highlightCode('mock', 'mock code');

      expect(result).toBe(MOCK_HTML);
    });

    it('should wrap a failure, such as an unknown language, in its typed error', async () => {
      mockDependencies.codeToHtml.mockRejectedValue(new Error('mock failure'));

      await expect(testHighlight.highlightCode('mock', 'mock code')).rejects.toThrow(HighlightCodeError);
    });
  });

  describe('unescape', () => {
    beforeEach(() => {
      vi.mocked(testHighlight.unescape).mockRestore();
    });

    it('should return the code as it was written, without its last line break', () => {
      const result = testHighlight.unescape('a &lt; b &amp;&amp; c &gt; &quot;d&quot;\n&amp;lt;\n');

      expect(result).toBe('a < b && c > "d"\n&lt;');
    });
  });

  describe('readText', () => {
    beforeEach(() => {
      vi.mocked(testHighlight.readText).mockRestore();
    });

    it('should return the text of the file', () => {
      mockDependencies.readFileSync.mockReturnValue(MOCK_HTML);

      const result = testHighlight.readText(MOCK_PAGE);

      expect(result).toBe(MOCK_HTML);
    });

    it('should wrap a read failure in its typed error', () => {
      mockDependencies.readFileSync.mockImplementation(() => {
        throw new Error('mock failure');
      });

      expect(() => testHighlight.readText(MOCK_PAGE)).toThrow(ReadFileError);
    });
  });

  describe('writeText', () => {
    beforeEach(() => {
      vi.mocked(testHighlight.writeText).mockRestore();
    });

    it('should write the text to the file', () => {
      testHighlight.writeText(MOCK_PAGE, MOCK_HTML);

      expect(mockDependencies.writeFileSync).toHaveBeenCalledOnce();
    });

    it('should wrap a write failure in its typed error', () => {
      mockDependencies.writeFileSync.mockImplementation(() => {
        throw new Error('mock failure');
      });

      expect(() => testHighlight.writeText(MOCK_PAGE, MOCK_HTML)).toThrow(WriteFileError);
    });
  });
});
