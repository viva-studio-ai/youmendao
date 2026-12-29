// 把打包好的 dist/ 放进本地的 gh-pages 分支，GitHub Pages 就从这个分支出。只动本机这个分支，不推送，也不碰你手上的文件。
// 用法：node tools/网页分支.mjs [文件夹名]，默认 dist。推送要自己来：git push origin gh-pages
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), DIST = resolve(ROOT, process.argv[2] ?? 'dist'), BRANCH = 'refs/heads/gh-pages';
for (const f of ['index.html', '.nojekyll']) if (!existsSync(join(DIST, f))) { console.error(`${DIST} 里没有 ${f}，先跑 tools/build。`); process.exit(1); }
const git = (a, env = {}) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'] }).trim();
const has = r => { try { return execFileSync('git', ['rev-parse', '-q', '--verify', r], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
if (git(['rev-parse', '--symbolic-full-name', 'HEAD']) === BRANCH) { console.error('你现在就在 gh-pages 分支上，先切回放代码的分支。'); process.exit(1); }
// 用一份临时的暂存区，把 dist/ 整个存成一次提交
const index = resolve(ROOT, git(['rev-parse', '--git-path', 'gh-pages.index'])), env = { GIT_INDEX_FILE: index };
rmSync(index, { force: true });
let tree; try { git(['--work-tree', DIST, 'add', '-A', '-f', '.'], env); tree = git(['write-tree'], env); } finally { rmSync(index, { force: true }); }
const old = has(BRANCH) || has('refs/remotes/origin/gh-pages');
if (old && git(['rev-parse', `${old}^{tree}`]) === tree) { if (!has(BRANCH)) git(['update-ref', BRANCH, old]); console.log('gh-pages 已经是这一份，没有变化。'); process.exit(0); }
// 没设过 git 署名也能存，用一个中性的；设过就用你自己的
const who = k => { try { return git(['config', k]); } catch { return ''; } }, me = who('user.name') && who('user.email') ? {} : { GIT_AUTHOR_NAME: '有门道', GIT_AUTHOR_EMAIL: 'dev@example.invalid', GIT_COMMITTER_NAME: '有门道', GIT_COMMITTER_EMAIL: 'dev@example.invalid' };
const commit = git(['commit-tree', tree, ...(old ? ['-p', old] : []), '-m', '更新网页'], me);
git(['update-ref', BRANCH, commit]);
console.log(`gh-pages 分支放好了，${git(['ls-tree', '-r', '--name-only', '-z', commit]).split('\0').filter(Boolean).length} 个文件。还没推送，要上网时跑：git push origin gh-pages`);
