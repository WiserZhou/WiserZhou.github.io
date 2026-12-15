import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, copyFileSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build, ROOT, compile, markdownSource } from './blog.mjs';
import { writer } from './write.mjs';

function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'yz-blog-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  copyFileSync(join(ROOT, 'index.html'), join(root, 'index.html'));
  mkdirSync(join(root,'posts'));
  return {root, read: path => readFileSync(join(root,path),'utf8')};
}

const data = {
  slug:'sample', title:'Test & 测试', summary:'A < B', date:'2026-01-05', lang:'zh-CN',
  tags:['3D'], body:'## 小节\n\n$x^2$\n\n## 小节\n\n```python\nprint("test")\n```'
};

test('Chinese headings, math, code and metadata validation', () => {
  const doc = compile('sample', markdownSource(data));
  assert.deepEqual(doc.toc.map(row=>row.id), ['s-小节','s-小节-2']);
  assert.match(doc.html, /class="katex"/);
  assert.match(doc.html, /hljs-built_in/);
  assert.equal(doc.lang, 'zh-CN');
  assert.throws(() => compile('sample',markdownSource({...data,date:'2026-02-30'})));
  assert.throws(() => compile('sample',markdownSource({...data,body:'# Duplicate title'})));
  assert.throws(() => compile('sample','---\ndraft: true\n---\n'), /草稿/);
});

test('The empty blog, drafts, newest-first order, homepage limit and unpublishing', t => {
  const {root,read} = workspace(t);
  mkdirSync(join(root,'.drafts'));
  writeFileSync(join(root,'.drafts','private.md'),'Draft-only material');
  assert.equal(build(root).length,0);
  assert.match(read('blog/index.html'), /No posts yet/);
  assert.doesNotMatch(read('index.html'),/id="recent"/);
  const names = ['three','one','four','two'];
  for (const [i, name] of names.entries()) {
    const date = ['03','01','04','02'][i];
    const doc = {...data, date:'2026-01-'+date, body:'Test.', title:name+' & 测试'};
    writeFileSync(join(root,'posts',name+'.md'),markdownSource(doc));
  }
  assert.deepEqual(build(root).map(p=>p.slug),['four','three','two','one']);
  assert.match(read('blog/index.html'),/four &amp; 测试/);
  assert.match(read('blog/feed.xml'),/A &lt; B/);
  assert.match(read('sitemap.xml'),/blog\/one\//);
  assert.match(read('index.html'),/blog\/two\//);
  assert.doesNotMatch(read('index.html'),/blog\/one\//);
  assert.match(read('blog/two/index.html'),/blog\/three\//);
  for (const name of ['index.html','blog/index.html','blog/feed.xml','sitemap.xml']) {
    const snapshot = read(name);
    assert.doesNotMatch(snapshot,/Draft-only material/);
    build(root);
    assert.equal(snapshot,read(name));
  }
  writeFileSync(join(root,'blog','three','keep.txt'),'untouched');
  for (const name of names) unlinkSync(join(root,'posts',name+'.md'));
  assert.equal(build(root).length,0);
  assert.equal(read('blog/three/keep.txt'),'untouched');
  assert.ok(!existsSync(join(root,'blog','three','index.html')));
  assert.doesNotMatch(read('blog/feed.xml'),/<item>/);
  assert.doesNotMatch(read('index.html'),/id="recent"/);
});

test('Local writer keeps drafts and unused images out of the site, and copies math for publication', async t => {
  const {root,read} = workspace(t);
  build(root);
  const server=writer(root);
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  async function send(action, payload) {
    const r=await fetch(url+'/write/'+action,{method:'POST',headers:{origin:url,'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const result=await r.json();
    assert.ok(r.ok,result.error);
    return result;
  }
  const image=await send('image',{...data,image:'data:image/png;base64,aGVsbG8='});
  const unused=await send('image',{...data,image:'data:image/png;base64,Zm9v'});
  const doc={...data,body:data.body+'\n\n![image]('+image.url+')'};
  await send('save',doc);
  assert.equal((await send('open',{slug:'sample'})).body,doc.body);
  const preview=await send('preview',doc);
  assert.match(preview.html,/noindex/);
  assert.equal(build(root).length,0);
  assert.ok(!existsSync(join(root,image.url)));
  await send('generate',doc);
  assert.ok(existsSync(join(root,image.url)));
  assert.ok(!existsSync(join(root,unused.url)));
  assert.ok(existsSync(join(root,'blog/assets/katex/fonts/KaTeX_Main-Regular.woff2')));
  assert.match(read('blog/sample/index.html'),/katex.min.css/);
  assert.doesNotMatch(read('blog/sample/index.html'),/noindex/);
  assert.match(read('index.html'),/Test &amp; 测试/);
});
