// The editor is served only by the local Node process, never linked from the site.
export const editor = String.raw`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>本地写作 · Yufan Zhou</title>
<link rel="stylesheet" href="/assets/css/home.css?v=6">
<script>
  if (matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark';
</script>
<style>
body { font: 15px/1.6 var(--font); letter-spacing:0; padding:0 clamp(14px,3vw,50px); }
header, .title, .bar, .toolbar, .options, .action { display:flex; align-items:center; gap: 12px; flex-wrap:wrap; }
header { min-height:76px; padding:12px 0; border-bottom:1px solid var(--rule); }
.title { margin-right:auto; font-size:1.2rem; font-weight:610; letter-spacing:0; }
label { display:block; font-size:.86rem; color:var(--quiet); }
input, textarea, button, select { color:var(--ink); font: inherit; border:1px solid var(--rule); border-radius:10px; padding:8px 12px; background:var(--paper); }
input, textarea { width:100%; font-size:15px; }
input::placeholder, textarea::placeholder { color:var(--quiet); opacity:1; }
select { max-width:min(52vw,18rem); }
button { border-radius:2em; font-weight:500; font-size:.89rem; }
button:hover { border-color:var(--accent); color:var(--accent); }
#generate { color:white; background:var(--action); border-color:var(--action); }
#generate:hover { background:#005cb9; }
main { display:grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap:clamp(18px,3.5vw,64px); padding-bottom: 25px; }
.bar { justify-content:space-between; min-height:60px; padding-block:12px; font-size:.86rem; color:var(--quiet); }
.bar a { color:var(--accent); }
.bar a:hover { text-decoration:underline; }
.options { gap:10px; flex-wrap:nowrap; margin-bottom:12px; align-items:end; }
.options label:first-child { flex:auto; min-width:110px; }
.options input, .options select { display:block; margin-top:4px; height:40px; }
#title { font-size:1.56rem; font-weight:550; margin-bottom:12px; letter-spacing:0; }
summary { cursor:pointer; color:var(--quiet); font-size:.91rem; margin-block:10px; }
details label { margin:8px 0; }
.toolbar { gap:4px; margin: 15px 0 7px; }
.toolbar button { font-size:.8rem; padding:4px 10px; color:var(--text); }
.toolbar button:hover { color:var(--accent); }
.toolbar span { color:var(--quiet); font-size:.79rem; margin-left:auto; }
#body { display:block; height: max(330px,calc(100svh - 460px)); padding:1rem; line-height:1.85; resize:vertical; }
#fields:has(details[open]) #body { height:max(260px,calc(100svh - 600px)); }
#body, #slug { font-family:var(--mono),system-ui; font-size:14px; }
.help, #feedback, #error { font-size:.84rem; margin-top:.65rem; color:var(--quiet); }
#error, #feedback a { color:var(--accent); }
#feedback a { text-decoration:underline; }
#pane { position:sticky; top:0; align-self:start; }
iframe { width:100%; height:calc(100svh - 176px); min-height:420px; border:1px solid var(--rule); border-radius:18px; background:var(--paper); }
#empty { min-height:420px; height:calc(100svh - 176px); background:var(--wash); border-radius:18px; display:grid; justify-items:center; align-content:center; padding:2rem; color:var(--quiet); }
#empty img { width:min(80%,370px); margin-bottom:.5rem; }
#empty[hidden], [hidden] { display:none; }
#state { font-size:.82rem; color:var(--quiet); }
#state.dirty { color:var(--accent); }
@media(max-width:920px) {
  main { grid-template-columns: minmax(0,1fr); }
  #pane { position:static; }
  .title { width:100%; }
  #empty { height:auto; min-height:250px; }
  .options { flex-wrap:wrap; }
  input, #body, #slug, select { font-size:16px; }
  button { min-height:44px; }
  .toolbar span { margin-left:0; }
}
</style>
</head>
<body>
<header>
  <h1 class="title"><img src="/images/mark.svg?v=3" alt="YZ" width="40" height="28">本地写作</h1>
  <select aria-label="打开文章" id="files"><option value="">打开草稿或文章</option></select>
  <button id="new">新建</button>
  <button id="import">导入 Markdown</button>
  <input type="file" id="file" accept=".md,.markdown,text/markdown" hidden>
  <button id="save" title="Ctrl / ⌘ + S">保存草稿</button>
  <button id="generate">生成发布文件</button>
</header>
<main>
  <section aria-label="撰写文章">
    <div class="bar"><strong>Markdown</strong><span id="state" role="status">仅保存在本机</span></div>
    <div id="fields">
      <input aria-label="文章标题" id="title" placeholder="文章标题">
      <div class="options">
        <label>网址后缀<input id="slug" placeholder="my-first-post" spellcheck="false" autocomplete="off"></label>
        <label>日期<input id="date" type="date"></label>
        <label>语言<select id="lang"><option value="zh-CN">中文</option><option value="en">English</option></select></label>
      </div>
      <details><summary>摘要与标签</summary>
        <label>摘要<input id="summary" placeholder="留空时使用第一段"></label>
        <label>标签<input id="tags" placeholder="3D vision, Robotics"></label>
      </details>
      <div class="toolbar">
        <button data-insert="## ">小标题</button>
        <button data-insert="**|**">加粗</button>
        <button data-insert="[|](https://)">链接</button>
        <button data-insert="$|$">公式</button>
        <button id="code">代码</button>
        <button id="picture">图片</button><input id="photo" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
        <span id="count"></span>
      </div>
      <textarea id="body" aria-label="Markdown 正文" placeholder="从一个问题开始…" spellcheck="false"></textarea>
    </div>
    <p class="help">用 Ctrl / ⌘ + S 保存到 .drafts/。生成发布文件后，检查改动并推送到 GitHub 才会上线。</p>
    <p id="feedback" role="status"></p>
  </section>
  <section id="pane" aria-label="文章预览">
    <div class="bar"><strong>实时预览</strong><a href="/blog/" target="_blank" rel="noopener">查看本地博客 ↗</a></div>
    <p id="error" role="alert"></p>
    <div id="empty"><img src="/images/research/notebook.webp" alt="">输入正文后，文章会在这里显示。</div>
    <iframe id="preview" title="草稿预览" sandbox="allow-same-origin" hidden></iframe>
  </section>
</main>
<script>
const $ = id => document.getElementById(id);
const fields = ['title','date','slug','summary','lang','tags','body'];
const today = () => new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
let editing='', dirty=false, timer, seq=0, listed='', files={drafts:[],posts:[]};
function form() {
  const data = Object.fromEntries(fields.map(k => [k,$(k).value]));
  data.tags=data.tags.split(/[,，]/).map(t=>t.trim()).filter(Boolean);
  return {...data, editing};
}
async function call(endpoint, body={}) {
  const res=await fetch('/write/'+endpoint, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await res.json();
  if(!res.ok) throw new Error(result.error);
  return result;
}
function on(fn) {
  return async (...args) => { try { await fn(...args); } catch(err) { $('feedback').textContent=err.message; } };
}
function updateList(data) {
  files=data;
  $('files').replaceChildren(new Option('打开草稿或文章',''));
  for(const [group,prefix] of [['drafts','草稿'],['posts','文章']])
    for(const slug of files[group]) $('files').add(new Option(prefix+' · '+slug,group+'/'+slug));
  if (![...$('files').options].some(o=>o.value===listed)) listed='';
  $('files').value=listed;
}
function change(flag, text) {
  dirty=flag;
  $('state').textContent=text;
  $('state').classList.toggle('dirty',flag);
}
function render() {
  clearTimeout(timer);
  const n=++seq;
  $('count').textContent=Array.from($('body').value.replace(/\s/g,'')).length+' 字符';
  $('error').textContent='';
  const blank=!$('body').value.trim();
  $('empty').hidden=!blank;
  $('preview').hidden=blank;
  if(blank) return;
  timer=setTimeout(async()=>{
    try {
      const data=await call('preview',form());
      if(n!==seq) return;
      const doc=new DOMParser().parseFromString(data.html,'text/html');
      doc.querySelectorAll('script,.mast,footer,.skip').forEach(el=>el.remove());
      doc.querySelectorAll('a:not([href^="#"])').forEach(a=>a.removeAttribute('href'));
      doc.documentElement.dataset.theme=document.documentElement.dataset.theme || 'light';
      const css=doc.createElement('style');
      css.textContent='html{scroll-padding-top:0}.post{padding:2rem 0}.post-end{display:none}.post h1{font-size:2rem}';
      doc.head.appendChild(css);
      const frame=$('preview');
      let y=0;
      try { y=frame.contentWindow.scrollY; } catch {}
      frame.onload=()=>frame.contentWindow.scrollTo({top:y,behavior:'instant'});
      frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
    } catch(err) { if(n===seq) $('error').textContent=err.message; }
  },200);
}
function changed(){
  change(true,'尚未保存');
  $('feedback').textContent='';
  render();
}
function fill(doc,slug='',source='') {
  editing=source ? slug : '';
  listed=source;
  $('files').value=source;
  for(const key of fields) $(key).value=doc[key] || '';
  $('date').value=doc.date||today();
  $('slug').value=slug;
  $('tags').value=(doc.tags||[]).join(', ');
  $('lang').value=doc.lang==='en'?'en':'zh-CN';
  $('feedback').textContent='';
  $('title').focus();
  change(false,source?'已打开 '+slug:'仅保存在本机');
  render();
}
function canSwitch() { return !dirty || confirm('还有未保存的内容。放弃这次修改吗？'); }
$('fields').addEventListener('input',changed);
$('new').onclick=()=>{if(canSwitch()) fill({})};
$('files').onchange=on(async()=>{
  const key=$('files').value;
  $('files').value=listed;
  if(!key || !canSwitch()) return;
  const [group,slug]=key.split('/');
  fill(await call('open',{slug,public:group==='posts'}),slug,key);
});
$('import').onclick=()=>{if(canSwitch()) $('file').click()};
$('file').onchange=on(async()=>{
  const file=$('file').files[0];
  $('file').value='';
  if(!file) return;
  const source=await file.text();
  const slug=file.name.replace(/\.(md|markdown)$/i,'');
  const data=/^(?:\uFEFF)?---\r?\n/.test(source) ? await call('import',{source}) : {body:source};
  fill(data,/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)?slug:'');
  changed();
});
$('save').onclick=on(async()=>{
  const data=form();
  const docs=await call('save',data);
  editing=data.slug;
  listed='drafts/'+editing;
  updateList(docs);
  change(false,'草稿已保存');
  $('feedback').textContent='.drafts/'+editing+'.md';
});
window.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s') {e.preventDefault();$('save').click()}
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
$('generate').onclick=on(async()=>{
  const data=form();
  const exists=files.posts.includes(data.slug);
  if(!data.slug || !data.title.trim() || !data.body.trim()) throw new Error('请填写标题、网址和正文。');
  if(!confirm((exists?'将替换已生成的同名文章。':'')+'将把正文和引用的本地图片写入可公开提交的文件。不会自动推送。继续吗？')) return;
  const result=await call('generate',data);
  editing=data.slug;
  listed='posts/'+editing;
  updateList(result);
  change(false,'已生成，尚未推送');
  const a=document.createElement('a');
  a.textContent='打开本地文章 ↗';
  a.href=result.url;
  a.target='_blank';
  a.rel='noopener';
  $('feedback').replaceChildren(a,'　确认无误后，提交 posts/、blog/、index.html 和 sitemap.xml。');
});
function insert(before,after=''){
  const el=$('body');
  const {selectionStart:a,selectionEnd:b}=el;
  const selected=el.value.slice(a,b);
  el.setRangeText(before+selected+after,a,b,'end');
  el.focus();
  el.setSelectionRange(a+before.length,b+before.length);
  changed();
}
document.querySelectorAll('[data-insert]').forEach(btn=>btn.onclick=()=>insert(...btn.dataset.insert.split('|')));
$('code').onclick=()=>{const fence=String.fromCharCode(96).repeat(3);insert('\n'+fence+'python\n','\n'+fence+'\n')};
$('picture').onclick=()=>{
  if(!$('slug').value){$('slug').focus();$('feedback').textContent='插图前先填写网址后缀。';return}
  $('photo').click();
};
async function addImage(file) {
  if(!file) return;
  if(file.size>11*1024*1024) throw new Error('图片超过 11 MB，请压缩后再试。');
  const image=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=reject;
    reader.readAsDataURL(file);
  });
  const {url}=await call('image',{slug:$('slug').value,image});
  insert('\n![',']('+url+')\n');
}
$('photo').onchange=on(async()=>{
  const file=$('photo').files[0];
  $('photo').value='';
  await addImage(file);
});
$('body').addEventListener('paste',on(async e=>{
  const img=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));
  if(img){e.preventDefault();await addImage(img)}
}));
fill({});
on(async()=>updateList(await call('list')))();
</script>
</body>
</html>`;
