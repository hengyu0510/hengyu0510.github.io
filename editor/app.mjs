import { GitHub, ManuscriptConflict, deployment, repository, validName } from './repository.mjs';
import { allDrafts, saveDraft, forgetDraft } from './drafts.mjs';
import { manuscript, renderManuscript } from './markdown.mjs';

const el = id => document.getElementById(id);
const catalog = new Map();
const drafts = new Map();
const pictures = new Map();
const latestSave = new WeakMap();
const siteRoot = document.body.dataset.siteRoot;
let current, github, conflict, connectToPublish = false, publishing = false;
let saves = Promise.resolve(), pendingSaves = 0, previewTimer, watchId = 0;
let mode = matchMedia('(min-width: 1100px)').matches ? 'split' : 'edit';

function tell(text = '', actions = []) {
  const notice = el('notice');
  notice.replaceChildren(text);
  for (const [label, url] of actions) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    notice.append(link);
  }
  notice.hidden = !text;
}

function remember(name) {
  try { sessionStorage.setItem('hengyu-open-article', name); } catch { /* Private browsing. */ }
}

function dirty(doc) {
  return doc.baseText === null || doc.text !== doc.baseText;
}

function heading(doc) {
  return manuscript(doc.text).title || '未命名文章';
}

function library() {
  const list = el('articles');
  const items = [...drafts.values()].sort((a, b) => b.updated - a.updated);
  const names = new Set(items.map(doc => doc.name));
  for (const article of catalog.values()) if (!names.has(article.name)) items.push(article);
  list.replaceChildren();
  for (const item of items) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-current', String(item.id ? item.id === current?.id : item.name === current?.name));
    const title = document.createElement('span');
    title.className = 'entry-title';
    title.textContent = item.id ? heading(item) : item.title;
    const detail = document.createElement('span');
    detail.className = 'entry-detail';
    detail.textContent = item.name.slice(0, 10) + (item.id && dirty(item) ? ' · 本机草稿' : '');
    button.append(title, detail);
    button.addEventListener('click', () => {
      openArticle(item);
      if (matchMedia('(max-width: 800px)').matches) el('library').open = false;
    });
    row.append(button);
    list.append(row);
  }
}

function clearPictures() {
  for (const url of pictures.values()) URL.revokeObjectURL(url);
  pictures.clear();
}

function preview() {
  clearTimeout(previewTimer);
  if (!current || mode === 'edit') return;
  const parts = manuscript(current.text);
  renderManuscript(parts, { siteRoot, pictures, catalog }, el('preview-title'), el('preview-body'));
  el('preview-date').textContent = current.name.slice(0, 10).replaceAll('-', '/');
}

function setMode(value) {
  mode = value;
  el('panes').dataset.mode = mode;
  el('source').hidden = mode === 'preview';
  document.querySelector('.preview').hidden = mode === 'edit';
  for (const button of el('modes').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  preview();
}

function refresh() {
  el('document-title').textContent = heading(current);
  el('filename').textContent = 'writing/_posts/' + current.name;
  el('count').textContent = current.text.replace(/\s/g, '').length.toLocaleString('zh-CN') + ' 字符';
  el('publish').disabled = publishing || !dirty(current);
  el('discard').hidden = !drafts.has(current.id) || !dirty(current);
  clearTimeout(previewTimer);
  previewTimer = setTimeout(preview, 120);
}

function openArticle(item) {
  watchId++;
  tell();
  clearPictures();
  current = item.id ? item : {
    id: crypto.randomUUID(), version: 0, name: item.name, text: item.text,
    baseText: item.text, images: [], updated: 0
  };
  for (const image of current.images) pictures.set(image.path, URL.createObjectURL(image.file));
  el('source').value = current.text;
  for (const id of ['source', 'download', 'insert-image']) el(id).disabled = false;
  el('save-state').textContent = dirty(current) ? '本机草稿' : '已提交的原稿';
  remember(current.name);
  refresh();
  library();
  preview();
  if (current.commit) watchDeployment(current);
}

// Each transaction receives the text as it was at the input event. Navigation
// and slower image writes cannot redirect an outstanding save to another file.
function persist(doc) {
  doc.updated = Date.now();
  drafts.set(doc.id, doc);
  const snapshot = { ...doc, images: [...doc.images] };
  latestSave.set(doc, snapshot);
  pendingSaves++;
  if (current === doc) el('save-state').textContent = '正在保存…';
  saves = saves.then(async () => {
    const saved = await saveDraft({ ...snapshot, id: doc.id, version: doc.version });
    if (saved.id !== doc.id) {
      const previous = doc.id;
      doc.id = saved.id;
      drafts.delete(previous);
      for (const draft of await allDrafts()) if (draft.id === previous) drafts.set(draft.id, draft);
    }
    doc.version = saved.version;
    drafts.set(doc.id, doc);
    if (latestSave.get(doc) === snapshot) doc.saveFailed = false;
    if (current === doc && latestSave.get(doc) === snapshot) {
      el('save-state').textContent = dirty(doc) ? '已存本机 · ' + new Date(snapshot.updated).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '已提交的原稿';
      library();
    }
  }).catch(() => {
    if (latestSave.get(doc) === snapshot) doc.saveFailed = true;
    if (current === doc && latestSave.get(doc) === snapshot) {
      el('save-state').textContent = '本机保存失败';
      tell('浏览器无法保存草稿，请下载原稿或保持页面打开。');
    }
  }).finally(() => { pendingSaves--; });
  return saves;
}

function edited() {
  let value = el('source').value;
  if ((current.baseText ?? current.text).includes('\r\n')) value = value.replace(/\n/g, '\r\n');
  current.text = value;
  persist(current);
  refresh();
}

function showDialog(id) {
  const dialog = el(id);
  const error = dialog.querySelector('.error');
  if (error) error.textContent = '';
  dialog.showModal();
}

function localDate() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function updatePath() {
  el('path-hint').textContent = 'writing/_posts/' + el('new-date').value + '-' + (el('new-slug').value || '…') + '.md';
}

el('new-article').onclick = () => {
  el('new-form').reset();
  delete el('new-slug').dataset.manual;
  el('new-date').value = localDate();
  updatePath();
  showDialog('new-dialog');
};
el('new-heading').oninput = () => {
  if (!el('new-slug').dataset.manual) {
    el('new-slug').value = el('new-heading').value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 100);
  }
  updatePath();
};
el('new-slug').oninput = () => {
  el('new-slug').dataset.manual = '1';
  updatePath();
};
el('new-date').oninput = updatePath;
el('new-form').onsubmit = event => {
  event.preventDefault();
  const title = el('new-heading').value.trim(), slug = el('new-slug').value.trim();
  const name = el('new-date').value + '-' + slug + '.md';
  const error = el('new-form').querySelector('.error');
  if (!title || !validName(name) || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug)) {
    error.textContent = '请填写标题，短名可使用汉字、字母、数字和连接号。';
    return;
  }
  if (new TextEncoder().encode(name).length > 255) {
    error.textContent = '这个短名超过了文件名长度限制，请缩短一些。';
    return;
  }
  if ([...catalog.values(), ...drafts.values()].some(doc => doc.name.toLowerCase() === name.toLowerCase())) {
    error.textContent = '已有同名原稿，请换一个短名或从文章列表打开它。';
    return;
  }
  const column = el('new-column').value;
  const metadata = column === 'notes' ? '' : '---\ncolumn: ' + column + '\n---\n\n';
  const doc = { id: crypto.randomUUID(), version: 0, name, baseText: null, text: metadata + '# ' + title + '\n\n', images: [] };
  drafts.set(doc.id, doc);
  el('new-dialog').close();
  openArticle(doc);
  persist(doc);
  if (mode === 'preview') setMode('edit');
  el('source').focus();
  el('source').setSelectionRange(doc.text.length, doc.text.length);
};

el('source').oninput = edited;
el('modes').onclick = event => { if (event.target.dataset.mode) setMode(event.target.dataset.mode); };
el('download').onclick = () => {
  const url = URL.createObjectURL(new Blob([current.text], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = current.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
el('discard').onclick = async () => {
  const doc = current;
  const text = doc.text;
  if (!window.confirm('放弃《' + heading(doc) + '》的本机修改？')) return;
  await saves;
  if (current !== doc || doc.text !== text) return;
  try { await forgetDraft(doc); } catch { tell('清除本机草稿失败，请重试。'); return; }
  if (current !== doc || doc.text !== text) return;
  drafts.delete(doc.id);
  const next = catalog.get(doc.name) ?? drafts.values().next().value ?? catalog.values().next().value;
  if (next) openArticle(next);
  else location.reload();
};

async function insertImage(file) {
  if (!file || !current) return;
  const extension = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/avif': 'avif' }[file.type];
  if (!extension) { tell('请选择 PNG、JPEG、GIF、WebP 或 AVIF 图片。'); return; }
  if (file.size > 25 * 1024 * 1024) { tell('单张配图最多 25 MB，请缩小图片后再插入。'); return; }
  const doc = current;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
  if (doc !== current) return;
  const path = 'media/' + Array.from(hash, n => n.toString(16).padStart(2, '0')).join('') + '.' + extension;
  if (!pictures.has(path)) {
    doc.images.push({ path, file });
    pictures.set(path, URL.createObjectURL(file));
  }
  const alt = file.name.replace(/\.[^.]+$/, '').replace(/[[\]\\]/g, '\\$&') || '配图';
  if (mode === 'preview') setMode('edit');
  const source = el('source');
  source.setRangeText('\n\n![' + alt + '](' + path + ')\n\n', source.selectionStart, source.selectionEnd, 'end');
  source.focus();
  edited();
}
el('insert-image').onclick = () => el('image-file').click();
el('image-file').onchange = async event => {
  try { await insertImage(event.target.files[0]); } catch { tell('读取配图失败，请重新选择文件。'); }
  event.target.value = '';
};
el('source').onpaste = async event => {
  const file = [...event.clipboardData.files].find(item => item.type.startsWith('image/'));
  if (file) {
    event.preventDefault();
    try { await insertImage(file); } catch { tell('读取剪贴板图片失败，请使用「插入图片」。'); }
  }
};

function connect(forPublish) {
  connectToPublish = forPublish;
  el('auth-form').reset();
  showDialog('auth-dialog');
}
el('account').onclick = () => {
  if (!github) { connect(false); return; }
  github = null;
  el('account').textContent = '连接 GitHub';
  tell('已断开 GitHub 连接。');
};
el('auth-dialog').addEventListener('close', () => { el('token').value = ''; });
el('auth-form').onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  const client = new GitHub(el('token').value.trim());
  try {
    const login = await client.account();
    if (!el('auth-dialog').open) return;
    github = client;
    el('account').textContent = login + ' · 断开';
    el('auth-dialog').close();
    if (connectToPublish) publishDialog();
    else tell('已连接 GitHub，可发布文章。');
  } catch (error) {
    el('auth-form').querySelector('.error').textContent = error.message;
  } finally { button.disabled = false; }
};

function attachments(doc) {
  return doc.images.filter(image => !image.uploaded && doc.text.includes(image.path));
}

function publishDialog() {
  const { error, title, metadata } = manuscript(current.text);
  if (error) { tell(error); return; }
  if (!github) { connect(true); return; }
  el('publish-summary').textContent = '《' + title + '》及本次使用的 ' + attachments(current).length + ' 张新配图';
  el('publish-path').textContent = 'writing/_posts/' + current.name;
  const hint = el('publish-form').querySelector('.hint');
  if (metadata.published === false) hint.textContent = '元信息中设置了 published: false。这次只会把原稿保存到仓库。';
  else if (current.name.slice(0, 10) > new Date().toISOString().slice(0, 10)) hint.textContent = '这是未来日期的文章。到达文章日期后，需要再构建一次网站才会上线。';
  else hint.textContent = '提交到 main 后，GitHub Pages 会自动构建网站。';
  showDialog('publish-dialog');
}
el('publish').onclick = publishDialog;
el('publish-form').onsubmit = async event => {
  event.preventDefault();
  if (publishing) return;
  publishing = true;
  const doc = current;
  const form = el('publish-form');
  for (const button of form.querySelectorAll('button')) button.disabled = true;
  el('confirm-publish').textContent = '正在提交…';
  try {
    await saves;
    const images = attachments(doc);
    const commit = await github.publish({ ...doc, images }, heading(doc));
    for (const image of images) image.uploaded = true;
    doc.commit = commit;
    doc.baseText = doc.text;
    await persist(doc);
    el('publish-dialog').close();
    watchDeployment(doc);
  } catch (error) {
    if (error instanceof ManuscriptConflict) {
      conflict = { doc, remote: error.remote };
      el('publish-dialog').close();
      el('merge-help').textContent = error.remote === null ? '远端原稿已移除。若要重新发布，请先核对并保存你的稿件。' : '对照 GitHub 当前版本，在下方整理要保留的文字，再重新发布。';
      el('remote-text').value = error.remote ?? '（远端文件已移除）';
      el('merged-text').value = doc.text;
      showDialog('merge-dialog');
    } else {
      form.querySelector('.error').textContent = error.message;
    }
  } finally {
    publishing = false;
    for (const button of form.querySelectorAll('button')) button.disabled = false;
    el('confirm-publish').textContent = '确认发布';
    refresh();
  }
};
el('merge-form').onsubmit = event => {
  event.preventDefault();
  const doc = conflict.doc;
  doc.baseText = conflict.remote;
  doc.text = el('merged-text').value;
  delete doc.commit;
  el('merge-dialog').close();
  openArticle(doc);
  persist(doc);
  tell('合并稿已保存在本机，核对后可发布。');
};

async function loadCatalog() {
  const response = await fetch('catalog.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('无法读取文章目录。');
  const articles = await response.json();
  catalog.clear();
  for (const article of articles) if (validName(article.name)) catalog.set(article.name, article);
}

async function watchDeployment(doc) {
  const ticket = ++watchId, sha = doc.commit;
  const checks = 'https://github.com/' + repository + '/commit/' + sha + '/checks';
  tell('原稿已提交，等待 GitHub Pages 部署。', [['查看部署', checks]]);
  for (let attempt = 0; attempt < 24; attempt++) {
    try {
      const run = await deployment(sha);
      if (ticket !== watchId) return;
      if (run?.status === 'completed') {
        if (run.conclusion !== 'success') {
          tell('原稿已提交，部署尚未成功。', [['查看构建日志', run.html_url]]);
          return;
        }
        await loadCatalog();
        if (ticket !== watchId) return;
        const article = catalog.get(doc.name);
        if (article && article.text === doc.baseText && !dirty(doc)) {
          await saves;
          if (ticket !== watchId || dirty(doc)) return;
          const version = doc.version;
          await forgetDraft(doc);
          if (ticket !== watchId || dirty(doc) || version !== doc.version) return;
          drafts.delete(doc.id);
          openArticle(article);
        }
        const actions = [['查看部署', run.html_url]];
        if (article) actions.unshift(['阅读文章', siteRoot + article.url.replace(/^\//, '')]);
        tell(article ? 'GitHub Pages 部署完成。' : '部署完成，文章暂未出现在网站目录中。可核对文章日期和 published 设置。', actions);
        return;
      }
    } catch {
      if (ticket !== watchId) return;
      tell('原稿已提交，可在 GitHub 查看部署进度。', [['查看部署', checks]]);
    }
    await new Promise(resolve => setTimeout(resolve, 6000));
    if (ticket !== watchId) return;
  }
  tell('原稿已提交，可在 GitHub 查看最新部署结果。', [['查看部署', checks]]);
}

for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => button.closest('dialog').close();
el('publish-dialog').addEventListener('cancel', event => { if (publishing) event.preventDefault(); });
window.addEventListener('beforeunload', event => {
  if (pendingSaves || current?.saveFailed || publishing) { event.preventDefault(); event.returnValue = ''; }
});
window.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && current) {
    event.preventDefault();
    if (dirty(current)) persist(current);
  }
});

async function start() {
  const [remote, local] = await Promise.allSettled([loadCatalog(), allDrafts()]);
  if (local.status === 'fulfilled') {
    for (const doc of local.value) {
      if (doc.commit && !dirty(doc) && catalog.get(doc.name)?.text === doc.text) {
        await forgetDraft(doc);
      } else drafts.set(doc.id, doc);
    }
  }
  let last;
  try { last = sessionStorage.getItem('hengyu-open-article'); } catch { /* Storage may be disabled. */ }
  const ordered = [...drafts.values()].sort((a, b) => b.updated - a.updated);
  const first = ordered.find(doc => doc.name === last) ?? catalog.get(last) ?? ordered[0] ?? catalog.values().next().value;
  if (matchMedia('(max-width: 800px)').matches) el('library').open = false;
  setMode(mode);
  if (current) { library(); refresh(); }
  else if (first) openArticle(first);
  else { el('source').placeholder = '点击「新建文章」开始写作。'; library(); }
  if (remote.status === 'rejected') tell('文章目录暂时无法读取。可以新建文章，或继续编辑本机草稿。');
  if (local.status === 'rejected') tell('浏览器存储不可用，请下载原稿以保存修改。');
}
start().catch(error => tell('打开写作台失败。' + error.message));
