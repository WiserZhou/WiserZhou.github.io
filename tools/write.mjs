// Only the local editor binds a port. Published pages never need Node.
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  ROOT, checkSlug, names, splitMarkdown, markdownSource, compile, articlePage, build, katexDir
} from './blog.mjs';
import { editor } from './editor.mjs';

const types = {
  '.css':'text/css', '.js':'text/javascript', '.html':'text/html', '.woff2':'font/woff2',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.svg':'image/svg+xml',
  '.webp':'image/webp', '.gif':'image/gif', '.mp4':'video/mp4', '.pdf':'application/pdf',
  '.xml':'application/xml', '.bib':'text/plain'
};

export function writer(root = ROOT) {
  const drafts = join(root, '.drafts');
  const articles = join(root, 'posts');
  const draftMedia = join(drafts, 'media');
  const draftFile = slug => join(drafts, checkSlug(slug) + '.md');
  const publicFile = slug => join(articles, checkSlug(slug) + '.md');
  const home = () => readFileSync(join(root, 'index.html'), 'utf8');
  const list = () => ({drafts:names(drafts), posts:names(articles)});
  const digest = buffer => createHash('sha256').update(buffer).digest('hex').slice(0, 20);

  function saveImage({ slug, image }) {
    checkSlug(slug);
    const m = /^data:image\/(png|webp|jpeg|gif);base64,([A-Za-z0-9+/=]+)$/.exec(image);
    if (!m) throw new Error('请选择 PNG、JPG、WebP 或 GIF 图片。');
    const buf = Buffer.from(m[2], 'base64');
    const filename = digest(buf) + '.' + m[1];
    const folder = join(draftMedia,slug);
    mkdirSync(folder,{recursive:true});
    writeFileSync(join(folder,filename), buf);
    return { url: '/blog/media/' + slug + '/' + filename };
  }

  function api(action, data) {
    if (action === 'list') return list();
    if (action === 'import') return splitMarkdown(data.source);
    if (action === 'image') return saveImage(data);
    if (action === 'open') {
      const file = data.public ? publicFile(data.slug) : draftFile(data.slug);
      return splitMarkdown(readFileSync(file, 'utf8'));
    }
    if (action === 'preview') {
      const text = {...data, title:data.title.trim() || '未命名', body:data.body.trim() || '…'};
      const post = compile('preview', markdownSource(text));
      return { html:articlePage(home(), post, {preview:true}) };
    }

    const slug = checkSlug(data.slug);
    const source = markdownSource(data);
    if (action === 'save') {
      if (existsSync(draftFile(slug)) && data.editing !== slug) throw new Error('同名草稿已存在，请从列表打开或更换网址。');
      mkdirSync(drafts, {recursive:true});
      writeFileSync(draftFile(slug), source);
      return list();
    }
    if (action === 'generate') {
      if (existsSync(publicFile(slug)) && data.editing !== slug) throw new Error('该网址已使用，请先打开原文。');
      const post = compile(slug, source);
      const images = new Set(Array.from(post.html.matchAll(/<img src="(\/blog\/media\/[a-z0-9-]+\/[a-f0-9]{20}\.(?:png|webp|jpeg|gif))"/g), m => m[1]));
      for (const url of images) {
        const local = join(drafts, url.slice('/blog/'.length));
        if (!existsSync(local) && !existsSync(join(root,url))) throw new Error('图片不存在 ' + url);
      }
      build(root, {slug,source});
      for (const url of images) {
        const local = join(drafts, url.slice('/blog/'.length));
        if (!existsSync(local)) continue;
        const dest = join(root,url);
        mkdirSync(join(dest,'..'),{recursive:true});
        writeFileSync(dest,readFileSync(local));
      }
      return { ...list(), url:post.url };
    }
    throw new Error('未知操作。');
  }

  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + server.address().port;
    const send = (status, type, data) => {
      res.writeHead(status, {'Content-Type':type, 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(data);
    };
    const json = (status, data) => send(status,'application/json; charset=utf-8',JSON.stringify(data));
    try {
      if (req.headers.host !== host) return json(403, {error:'请使用终端中的本地链接。'});
      const path = new URL(req.url, 'http://' + host).pathname;
      if (req.method === 'POST' && path.startsWith('/write/')) {
        if (req.headers.origin !== 'http://' + host || req.headers['content-type'] !== 'application/json')
          return json(403, {error:'请使用本地编辑器。'});
        let raw = '';
        req.setEncoding('utf8');
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 16 * 1024 * 1024) return json(413, {error:'文件过大，请先压缩图片。'});
        }
        return json(200, api(path.slice('/write/'.length), JSON.parse(raw)));
      }
      if (req.method !== 'GET') return send(405, 'text/plain', 'Method not allowed');
      if (path === '/write/') return send(200, 'text/html; charset=utf-8', editor);
      const file = (path.endsWith('/') ? path + 'index.html' : path).slice(1);
      const mime = types[extname(file)];
      const allowed = /^(?:index\.html$|(?:blog|assets|images)\/[a-zA-Z0-9._/-]+$)/;
      if (mime && allowed.test(file) && !file.split('/').some(part => part.startsWith('.'))) {
        let full = join(root,file);
        if (file.startsWith('blog/assets/katex/')) full = join(katexDir,file.slice('blog/assets/katex/'.length));
        if (!existsSync(full) && file.startsWith('blog/media/')) full = join(drafts,file.slice('blog/'.length));
        if ((full.startsWith(resolve(root)+sep) || full.startsWith(katexDir+sep)) &&
            existsSync(full) && statSync(full).isFile()) {
          return send(200, mime, readFileSync(full));
        }
      }
      return send(404,'text/plain','Not found');
    } catch (err) {
      return json(400, {error:err.message});
    }
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = writer();
  app.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
    console.log('本地编辑器  http://127.0.0.1:' + app.address().port + '/write/');
    console.log('Ctrl+C 停止。草稿目录 .drafts/ ，不会自动提交或推送到 GitHub。');
  });
}
