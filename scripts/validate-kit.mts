import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeHTMLStrict } from 'entities';
import GithubSlugger from 'github-slugger';
import { marked, Parser, TextRenderer, type Token } from 'marked';
import { parseDocument } from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
const problems = new Set<string>();
const files = new Set(execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
  cwd: root,
  encoding: 'utf8',
}).split('\0').filter((path) => path && existsSync(join(root, path))));

const localTargets = new Set([...files, '.']);
const skillPaths = new Set<string>();

for (const file of files) {
  for (let directory = posix.dirname(file); !localTargets.has(directory); directory = posix.dirname(directory)) {
    localTargets.add(directory);
  }
  const skillFolder = /^\.agents\/skills\/[^/]+\//.exec(file)?.[0];
  if (skillFolder) skillPaths.add(`${skillFolder}SKILL.md`);
}

const frontmatter = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const markdown = new Map<string, Token[]>();

for (const file of files) {
  if (!file.toLowerCase().endsWith('.md')) continue;
  const source = readFileSync(join(root, file), 'utf8').replace(/^\uFEFF/, '');
  markdown.set(file, marked.lexer(source.replace(frontmatter, '')));
  if (skillPaths.has(file)) validateSkillMetadata(file, source);
}

for (const path of skillPaths) {
  if (!files.has(path)) problems.add(`${path}: missing SKILL.md for this skill folder`);
}

function validateSkillMetadata(file: string, source: string) {
  const header = frontmatter.exec(source)?.[1];
  if (!header) {
    problems.add(`${file}: expected YAML frontmatter at the start of the file`);
    return;
  }

  let values: unknown;
  try {
    const document = parseDocument(header);
    if (document.errors.length) throw document.errors[0];
    values = document.toJS({ mapAsMap: true, maxAliasCount: 0 });
  } catch (error) {
    problems.add(`${file}: invalid YAML frontmatter (${String(error)})`);
    return;
  }
  if (!(values instanceof Map)) {
    problems.add(`${file}: frontmatter must be a mapping`);
    return;
  }

  const name = values.get('name');
  if (typeof name !== 'string' || name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    problems.add(`${file}: name must be 1–64 lowercase letters, digits, or single separating hyphens`);
  } else if (name !== posix.basename(posix.dirname(file))) {
    problems.add(`${file}: name "${name}" must match its skill folder`);
  }

  const textLimits = { description: 1024, compatibility: 500, license: Infinity, 'allowed-tools': Infinity };
  for (const [field, limit] of Object.entries(textLimits)) {
    if (field !== 'description' && !values.has(field)) continue;
    const value = values.get(field);
    if (typeof value !== 'string' || !value.trim()) {
      problems.add(`${file}: ${field} must be a nonempty string`);
    } else if ([...value].length > limit) {
      problems.add(`${file}: ${field} must be at most ${limit} characters`);
    }
  }

  if (values.has('metadata')) {
    const metadata = values.get('metadata');
    if (!(metadata instanceof Map) || [...metadata].some(([key, value]) => typeof key !== 'string' || typeof value !== 'string')) {
      problems.add(`${file}: metadata must map strings to strings`);
    }
  }
}

const anchorsByFile = new Map<string, Set<string>>();
const parser = new Parser();
const textRenderer = new TextRenderer();
textRenderer.html = () => '';
textRenderer.text = (token) => token.type === 'escape' ? token.text : decodeHTMLStrict(token.text);

for (const [file, tokens] of markdown) {
  const anchors = new Set<string>();
  const slugger = new GithubSlugger();
  marked.walkTokens(tokens, (token) => {
    if (token.type === 'heading') {
      anchors.add(slugger.slug(parser.parseInline(token.tokens, textRenderer)));
    }
    if (token.type === 'html') {
      const visibleHtml = token.text.replace(/<!--[\s\S]*?-->/g, '');
      for (const anchor of visibleHtml.matchAll(/<a\b[^>]*?\sname\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
        anchors.add(decodeHTMLStrict(anchor[1] ?? anchor[2]));
      }
    }
  });
  anchorsByFile.set(file, anchors);
}

function resolveLocalLink(file: string, href: string) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return;

  const [, rawPath, rawAnchor = ''] = /^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/s.exec(href)!;
  try {
    const path = decodeURIComponent(rawPath);
    const anchor = decodeURIComponent(rawAnchor);
    if (!path) return { target: file, anchor };
    const repoPath = path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(file), path);
    const target = posix.normalize(repoPath).replace(/\/$/, '');
    return { target, anchor };
  } catch {
    problems.add(`${file}: link has invalid URL encoding (${href})`);
  }
}

const scriptReference = /(?<![\w./-])(?:\.\/)?(?:\.agents\/skills\/[\w-]+\/)?scripts\/[\w./-]+\.[\w-]+(?![\w./-])/g;

for (const [file, tokens] of markdown) {
  marked.walkTokens(tokens, (token) => {
    if (token.type === 'link' || token.type === 'image') {
      const location = resolveLocalLink(file, token.href);
      if (!location) return;
      const { target, anchor } = location;
      if (!localTargets.has(target)) {
        problems.add(`${file}: missing local link target (${token.href})`);
      } else if (anchor && anchorsByFile.has(target) && !anchorsByFile.get(target)?.has(anchor)) {
        problems.add(`${file}: missing Markdown anchor (${token.href})`);
      }
    }
    if (token.type === 'code' || token.type === 'codespan') {
      for (const [reference] of token.text.matchAll(scriptReference)) {
        const path = reference.replace(/^\.\//, '');
        const inRepo = path.startsWith('.agents/skills/');
        if (!inRepo && !skillPaths.has(file)) continue;
        const target = inRepo ? posix.normalize(path) : posix.join(posix.dirname(file), path);
        if (!files.has(target)) problems.add(`${file}: missing bundled script (${reference})`);
      }
    }
  });
}

const readme = markdown.get('README.md') ?? [];
const catalogStart = readme.findIndex((token) => token.type === 'heading' && token.depth === 2 && token.text === 'Skill catalog');
const catalogCounts = new Map<string, number>();

if (catalogStart === -1) {
  problems.add('README.md: missing Skill catalog section');
} else {
  const afterHeading = readme.slice(catalogStart + 1);
  const nextSection = afterHeading.findIndex((token) => token.type === 'heading' && token.depth <= 2);
  const catalog = nextSection === -1 ? afterHeading : afterHeading.slice(0, nextSection);
  marked.walkTokens(catalog, (token) => {
    if (token.type !== 'link') return;
    const link = resolveLocalLink('README.md', token.href);
    if (link && skillPaths.has(link.target)) {
      catalogCounts.set(link.target, (catalogCounts.get(link.target) ?? 0) + 1);
    }
  });
  for (const path of skillPaths) {
    const count = catalogCounts.get(path) ?? 0;
    if (count !== 1) problems.add(`README.md: Skill catalog lists ${path} ${count} times (expected once)`);
  }
}

if (problems.size) {
  for (const problem of [...problems].sort()) console.error(problem);
  process.exitCode = 1;
} else {
  console.log(`Validated ${skillPaths.size} skills and ${markdown.size} Markdown files.`);
}
