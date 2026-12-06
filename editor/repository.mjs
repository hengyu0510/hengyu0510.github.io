const api = 'https://api.github.com';
export const repository = 'hengyu0510/hengyu0510.github.io';
const project = '/repos/' + repository;
const folder = 'writing/_posts/';

function base64(bytes) {
  let binary = '';
  for (let start = 0; start < bytes.length; start += 16384) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 16384));
  }
  return btoa(binary);
}

async function request(path, token, method = 'GET', payload) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (payload) headers['Content-Type'] = 'application/json';
  const response = await fetch(api + path, {
    method, headers, body: payload ? JSON.stringify(payload) : undefined,
    credentials: 'omit', redirect: 'error', cache: 'no-store'
  });
  const data = await response.json();
  if (response.ok) return data;
  let message = 'GitHub 请求失败（' + response.status + '）。' + (data.message || '');
  if (response.status === 401) message = 'GitHub 令牌无效或已过期，请重新连接。';
  if (response.status === 403) message = 'GitHub 拒绝了请求，请检查仓库的 Contents 写入权限和 API 请求额度。';
  const error = new Error(message);
  error.status = response.status;
  throw error;
}

export function validName(name) {
  return /^\d{4}-\d{2}-\d{2}-[^/\\\x00-\x1f]+\.md$/u.test(name);
}

export class ManuscriptConflict extends Error {
  constructor(remote) {
    super('原稿在 GitHub 上已有变动，请对照远端版本后再发布。');
    this.remote = remote;
  }
}

export class GitHub {
  constructor(token, branch = 'main') {
    this.token = token;
    this.branch = branch;
  }

  async account() {
    const [user, repo] = await Promise.all([request('/user', this.token), request(project, this.token)]);
    if (repo.permissions?.push === false) throw new Error('这个 GitHub 账号没有该仓库的写入权限。');
    return user.login;
  }

  async read(name, ref) {
    if (!validName(name)) throw new Error('原稿文件名无效。');
    let file;
    try {
      file = await request(project + '/contents/' + folder + encodeURIComponent(name) + '?ref=' + encodeURIComponent(ref), this.token);
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
    if (file.type !== 'file') throw new Error('目标路径已被其他类型的文件占用。');
    if (file.encoding !== 'base64') file = await request(project + '/git/blobs/' + file.sha, this.token);
    const bytes = Uint8Array.from(atob(file.content), c => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  }

  async publish({ name, text, baseText, images }, title) {
    if (!validName(name) || !this.token) throw new Error('请连接 GitHub 并选择一篇原稿。');
    const branch = await request(project + '/branches/' + encodeURIComponent(this.branch), this.token);
    const head = branch.commit.sha;
    const baseTree = branch.commit.commit.tree.sha;
    const remote = await this.read(name, head);
    // Matching the desired text also makes a retry after a lost response safe.
    if (remote !== baseText && remote !== text) throw new ManuscriptConflict(remote);
    const entries = [{ path: folder + name, type: 'blob', mode: '100644', content: text }];
    for (const image of images) {
      if (!/^media\/[a-f0-9]{64}\.(png|jpg|gif|webp|avif)$/.test(image.path)) throw new Error('配图路径无效。');
      const blob = await request(project + '/git/blobs', this.token, 'POST', {
        content: base64(new Uint8Array(await image.file.arrayBuffer())), encoding: 'base64'
      });
      entries.push({ path: folder + image.path, type: 'blob', mode: '100644', sha: blob.sha });
    }
    const tree = await request(project + '/git/trees', this.token, 'POST', { base_tree: baseTree, tree: entries });
    if (tree.sha === baseTree) return head;
    const commit = await request(project + '/git/commits', this.token, 'POST', {
      message: (remote === null ? 'Publish ' : 'Update ') + title, tree: tree.sha, parents: [head]
    });
    try {
      await request(project + '/git/refs/heads/' + encodeURIComponent(this.branch), this.token, 'PATCH', {
        sha: commit.sha, force: false
      });
    } catch (error) {
      if (error.status === 409 || error.status === 422) {
        throw new Error('分支已更新或受保护。草稿已保留，可重试发布并检查 GitHub 的分支规则。');
      }
      throw error;
    }
    return commit.sha;
  }
}

export async function deployment(commit) {
  const result = await request(project + '/actions/workflows/static.yml/runs?head_sha=' + encodeURIComponent(commit) + '&per_page=1');
  return result.workflow_runs[0];
}
