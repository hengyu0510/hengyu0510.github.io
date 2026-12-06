const md = window.markdownit({ html: true }).use(window.texmath, {
  engine: window.katex, delimiters: ['dollars', 'brackets'],
  katexOptions: { output: 'mathml', trust: false, strict: 'ignore' }
});

// Preserve code examples and hide author comments. Raw tags stay inert in the editor.
const rawHTML = (tokens, index) => md.utils.escapeHtml(tokens[index].content.replace(/<!--[\s\S]*?-->/g, ''));
md.renderer.rules.html_block = rawHTML;
md.renderer.rules.html_inline = rawHTML;

export function manuscript(text) {
  let body = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let metadata = {};
  let error = '';
  if (/^---[ \t]*\n/.test(body)) {
    const match = /^---[ \t]*\n([\s\S]*?)^---[ \t]*(?:\n|$)/m.exec(body);
    if (!match) return { body, title: '', metadata, error: '请用单独一行 --- 结束 YAML 元信息。' };
    try {
      metadata = window.jsyaml.load(match[1], { schema: window.jsyaml.JSON_SCHEMA }) ?? {};
      if (typeof metadata !== 'object' || Array.isArray(metadata)) throw new Error('元信息应为键值对。');
    } catch (cause) {
      metadata = {};
      error = 'YAML 元信息有误。' + cause.message;
    }
    body = body.slice(match[0].length);
  }
  const heading = /^(?:[ \t]*\n)* {0,3}#[ \t]+([^\n]+)(?:\n|$)/.exec(body);
  const title = heading?.[1].replace(/[ \t]+#+[ \t]*$/, '').trim() ?? '';
  return {
    body: heading ? body.slice(heading[0].length) : body, metadata, title,
    error: error || (title ? '' : '请在原稿开头或 YAML 元信息之后，用「# 标题」填写文章标题。')
  };
}

function destination(value, env) {
  if (!value || value.startsWith('#') || value.startsWith('?') || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value)) return value;
  const root = new URL(env.siteRoot, location.origin);
  const folder = new URL('writing/_posts/', root);
  const path = value.startsWith('/') ? new URL(value.slice(1), root) : new URL(value, folder);
  if (path.pathname.startsWith(folder.pathname)) {
    const relative = decodeURIComponent(path.pathname.slice(folder.pathname.length));
    if (env.pictures.has(relative)) return env.pictures.get(relative);
    const article = env.catalog.get(relative);
    if (article) return new URL(article.url.replace(/^\//, ''), root).pathname + path.search + path.hash;
  }
  return path.href;
}

for (const [rule, attr] of [['image', 'src'], ['link_open', 'href']]) {
  const render = md.renderer.rules[rule];
  md.renderer.rules[rule] = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const value = token.attrGet(attr);
    try { token.attrSet(attr, destination(value, env)); } catch { token.attrSet(attr, ''); }
    if (rule === 'link_open') {
      token.attrSet('target', '_blank');
      token.attrSet('rel', 'noopener noreferrer');
    }
    return render ? render(tokens, index, options, env, renderer) : renderer.renderToken(tokens, index, options);
  };
}

export function renderManuscript(parts, env, heading, body) {
  const title = parts.metadata.article_title ?? parts.title;
  heading.innerHTML = md.renderInline(String(title || '未命名文章'), env);
  body.innerHTML = md.render(parts.body, env);
}
