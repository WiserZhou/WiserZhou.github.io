# Yufan Zhou

[Academic homepage](https://wiserzhou.github.io/) · [Blog](https://wiserzhou.github.io/blog/) · [写作指南](docs/blog.md) · [Volume Pose Transformer](https://wiserzhou.github.io/vpt-project-page/) · [Paper](https://arxiv.org/abs/2612.16380)

GitHub Pages serves the root of the `main` branch directly. For a local preview, run `python3 -m http.server 8000 --bind 127.0.0.1` here and visit [localhost](http://127.0.0.1:8000/).

- Edit `index.html` for the profile, publications and experience. Layout and interactions live in `assets/css/home.css`, `assets/js/site.js` and `assets/js/home.js`.
- For the local Markdown editor, use Node.js 22+, run `npm ci` and `npm run write`, then open the local URL printed in the terminal. Only `posts/*.md` is compiled by `npm run build`. Keep drafts and their pictures in the ignored `.drafts/` directory. Run the build when changing shared page elements and commit its output with the sources. See the [writing guide](docs/blog.md).
- Each paper links to a plain file in `assets/bib/`. The citation dialog, copy button and download all use that file. See the [author credits and sources](docs/publication-credits.md) for role annotations.
- The publication previews in `images/research/` pair muted MP4 loops with WebP stills. Use the same basename and a 16∶9 frame for both. The page plays visible previews and defaults to stills when visitors prefer reduced motion or use data saving.
- `assets/Yufan-Zhou-CV.pdf` and `assets/English_CV.pdf` mirror the compiled English CV from the LaTeX source in the `WiserZhou/CV` repository. Copy the compiled PDF to both paths when updating it. The print layout in `assets/css/print.css` remains as a compact printable page.
- Keep `vpt-project-page/` at this path for links in the paper. It includes the static 3D examples, comparison images and videos. Its viewer uses a local Three.js r158 bundle with OrbitControls. The distribution license is beside the bundle.
- The original AcadHomepage template is credited below. The current site uses `.nojekyll`, so changes to the legacy templates and Markdown pages do not update the live homepage.

## Publication previews

The previews illustrate the methods and results below. The homepage loads the rendered videos and stills so that visitors can browse the papers without downloading 3D models.

- [URA](https://ura-humanoid.github.io/) compares two simulated Unitree G1 flips from `WiserZhou/ura` (`g1_360flip_before.mp4` and `g1_360flip_after.mp4`). Both clips use the same timing, with slow motion during the flip. The preview uses a shared neutral background and soft shadows.
- [VPT](https://wiserzhou.github.io/vpt-project-page/#demo) uses the LM-O watering can (example 1426). The preview follows the selected head and marks five of its 10,000 occupied-voxel correspondences.
- [OmniPart](https://omnipart.github.io/) uses [sample 010](https://huggingface.co/datasets/omnipart/OmniPart-page-assets/tree/main/3d-models). All three views use the part displacements between the original and exploded Gaussian splats.
- [MTID, Figure 2](https://arxiv.org/pdf/2507.03393#page=4) and the [project overview](https://yuankjing.github.io/MTID-Project-Page/) guide the animation of the temporal U-Net. The grids and pulses illustrate masked initialization, latent guidance and joint denoising. They are schematic.
- [FreeBlend, Figure 2](https://arxiv.org/pdf/2502.05606#page=4) supplies the two concept images and the first cat–car result. The preview cycles through the three FreeBlend examples in [Figure 3](https://arxiv.org/pdf/2502.05606#page=7) and [Figure 10](https://arxiv.org/pdf/2502.05606#page=16). The moving lines illustrate the two inputs converging. The transitions separate finished images.

<details>
<summary>Original template documentation</summary>


<h1 align="center">
AcadHomepage
</h1>

<div align="center">

[![](https://img.shields.io/github/stars/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/forks/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/issues/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/license/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io/blob/main/LICENSE)  | [中文文档](./docs/README-zh.md) 
</div>

<p align="center">A Modern and Responsive Academic Personal Homepage</p>

<p align="center">
    <br>
    <img src="docs/screenshot.png" width="100%"/>
    <br>
</p>

Some examples:
- [Demo Page](https://rayeren.github.io/acad-homepage.github.io/)
- [Personal Homepage of the author](https://rayeren.github.io/)

## Key Features
- **Automatically update google scholar citations**: using the google scholar crawler and github action, this REPO can update the author citations and publication citations automatically.
- **Support Google analytics**: you can trace the traffics of your homepage by easy configuration.
- **Responsive**: this homepage automatically adjust for different screen sizes and viewports.
- **Beautiful and Simple Design**: this homepage is beautiful and simple, which is very suitable for academic personal homepage.
- **SEO**: search Engine Optimization (SEO) helps search engines find the information you publish on your homepage easily, then rank it against similar websites.

## Quick Start

1. Fork this REPO and rename to `USERNAME.github.io`, where `USERNAME` is your github USERNAME.
1. Configure the google scholar citation crawler:
    1. Find your google scholar ID in the url of your google scholar page (e.g., https://scholar.google.com/citations?user=SCHOLAR_ID), where `SCHOLAR_ID` is your google scholar ID.
    1. Set GOOGLE_SCHOLAR_ID variable to your google scholar ID in `Settings -> Secrets -> Actions -> New repository secret` of the REPO website with `name=GOOGLE_SCHOLAR_ID` and `value=SCHOLAR_ID`.
    1. Click the `Action` of the REPO website and enable the workflows by clicking *"I understand my workflows, go ahead and enable them"*. This github action will generate google scholar citation stats data `gs_data.json` in `google-scholar-stats` branch of your REPO. When you update your main branch, this action will be triggered. This action will also be trigger 08:00 UTC everyday.
1. Generate favicon using [favicon-generator](https://redketchup.io/favicon-generator) and download all generated files to `REPO/images`.
1. Modify the configuration of your homepage `_config.yml`:
    1. `title`: the title of your homepage
    1. `description`: the description of your homepage
    1. `repository`: USER_NAME/REPO_NAME  
    1. `google_analytics_id` (optional): google analytics ID
    1. SEO Related keys (optional): get these keys from search engine consoles (e.g. Google, Bing and Baidu) and paste here.
    1. `author`: the author information of this homepage, including some other websites, emails, city and univeristy.
    1. More configuration details are described in the comments.
1. Add your homepage content in `_pages/about.md`.
    1. You can use html+markdown syntax just same as jekyll.
    1. You can use a `<span>` tag with class `show_paper_citations` and attribute `data` to display the citations of your paper. Set the data to the google scholar paper ID. For
        ```html
        <span class='show_paper_citations' data='DhtAFkwAAAAJ:ALROH1vI_8AC'></span>
        ``` 
        > Q: How to get the google scholar paper ID?   
        > A: Enter your google scholar homepage and click the paper name. Then you can see the paper ID from `citation_for_view=XXXX`, where `XXXX` is the required paper ID.
1. Your page will be published at `https://USERNAME.github.io`.

## Debug Locally

1. Clone your REPO to local using `git clone`.
1. Install Jekyll building environment, including `Ruby`, `RubyGems`, `GCC` and `Make` following [the installation guide](https://jekyllrb.com/docs/installation/#requirements).
1. Run `bash run_server.sh` to start Jekyll livereload server.
1. Open http://127.0.0.1:4000 in your browser.
1. If you change the source code of the website, the livereload server will automatically refresh.
1. When you finish the modification of your homepage, `commit` your changings and `push` to your remote REPO using `git` command.

# Acknowledges

- AcadHomepage incorporates Font Awesome, which is distributed under the terms of the SIL OFL 1.1 and MIT License.
- AcadHomepage is influenced by the github repo [mmistakes/minimal-mistakes](https://github.com/mmistakes/minimal-mistakes), which is distributed under the MIT License.
- AcadHomepage is influenced by the github repo [academicpages/academicpages.github.io](https://github.com/academicpages/academicpages.github.io), which is distributed under the MIT License.

</details>
