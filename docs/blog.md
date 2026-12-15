# 在个人主页写博客

公开网址是 [wiserzhou.github.io/blog/](https://wiserzhou.github.io/blog/)，订阅地址是 [RSS](https://wiserzhou.github.io/blog/feed.xml)。主页、博客与论文项目页在同一个仓库里，GitHub Pages 直接发布 `main` 分支里的静态文件。

## 开始写

在本机安装 Node.js 22 或更新版本。首次使用时，在主页仓库根目录执行下面的命令。

```sh
npm ci
npm run write
```

用浏览器打开终端列出的 [本地编辑器](http://127.0.0.1:4173/write/)。以后打开编辑器只需要 `npm run write`。端口被占用时，可以执行 `PORT=4174 npm run write`。用 Ctrl+C 关闭服务。

1. 点「新建」或「导入 Markdown」。填写标题、日期、语言和网址后缀。例如，`first-note` 对应 `/blog/first-note/`。网址后缀用小写英文、数字和短横线，首次发布后建议保持不变。
2. 正文从二级标题 `##` 开始。可以直接粘贴图片、写公式和代码。右侧同步预览。摘要留空会使用正文第一段，标签用逗号隔开。
3. 点「保存草稿」或按 Ctrl / ⌘ + S。编辑器把 Markdown 和待用图片放在 `.drafts/`，该目录已加入 Git 忽略列表。未生成的内容留在这台电脑上，请自行保留本地备份。
4. 继续写作时，从顶部菜单打开草稿。修改已发布文章时，先选菜单中「文章」开头的那一项，修改后可以另存本地草稿，原网页会保留到下次生成。

## 公开一篇文章

1. 选择「生成发布文件」，打开本地文章核对标题、图片、公式和链接。该操作会更新公开用 Markdown、静态文章页、博客目录、首页最近三篇、RSS 和站点地图，也会复制文章使用的插图。编辑器不会自动提交或推送。
2. 在仓库根目录检查准备公开的文件。`posts/` 内的源文件也会公开，日期仅用于展示和排序。不要把未准备公开的文章放进 `posts/`。
3. 确认文件后提交到主页仓库。

```sh
git status --short
git add -- posts/ blog/ index.html sitemap.xml
git diff --cached --stat
git commit -m "Publish a blog post"
git push origin main
```

GitHub Pages 完成部署以后，打开线上文章检查。其他访客能访问公开文章，无法通过博客页面访问本机的编辑器。

## 直接使用 Markdown

也可以在 `posts/` 里创建 `first-note.md`。这个目录在第一次生成文章时自动创建。下面是文件格式。

````markdown
---
title: "文章标题"
date: 2026-12-15
lang: zh-CN
summary: "文章的简短介绍"
tags: [Vision, Geometry]
---

正文可以使用行内公式 $u=fX/Z+c$。

## 一个例子

$$
p \sim K(RX+t)
$$

```python
def project(x, z, f):
    return f * x / z
```
````

在根目录执行 `npm run build`，打开本地博客检查，然后按上面的步骤提交。使用 `lang: en` 可以切换成英文文章。支持 Markdown 表格、链接、列表、围栏代码块、KaTeX 公式和二级标题目录。文章不能直接嵌入 HTML。手工放置的公开图片可以使用 `/blog/media/文章后缀/文件名.png` 形式的路径。

## 更新与下架

- 修改文章时，更新对应的 Markdown，再运行 `npm run build`。编辑器的「生成发布文件」已经包含这一步。
- 下架时，先将对应的 Markdown 移到本地 `.drafts/` 下没有同名文件的位置，再运行 `npm run build`，核对移除的网页和目录。图片可能被多篇文章共用，编译器会保留它们。提交时使用 `git add -A -- posts/ blog/ index.html sitemap.xml` 记录已删除的文件。曾经公开过的内容仍可能存在于 Git 历史和读者的订阅中。
- 更新主页导航、邮箱、页脚或模板时，请运行 `npm run build` 同步博客，再用 `npm test` 核对发布和草稿处理逻辑。不要手工修改生成的 `blog/index.html`、`blog/文章后缀/index.html` 或 `blog/feed.xml`。
