# 设计契约

## 当前形态：立项骨架

本仓处于立项阶段，沿用家族（fundamentals、media-fundamentals、schematics、mechanical-design、design）的初稿形态：章节源文件 `chapters/*.md` + `build.mjs` 生成单文件静态书站 `docs/index.html`。书站无运行时 JS，支持深色模式（CSS 媒体查询）与打印样式，版心约 720px，章节间锚点导航。

源文件格式与 Folio 出版链路兼容：首行 `# 标题` 作为章节标题，第一个 blockquote 作为章节描述，文件名数字前缀决定排序。迁移 Folio 时章节内容零改动，新增 `folio.rktd` 与 `pollen-pilot/` 适配器即可。

## 与家族前作的分工

- 「基本功」系列：主系列《AI 时代的基本功》建立计算机通识，领域篇《音视频的基本功》进入音视频，本书为领域篇第二册，进入界面设计。
- 本书管屏幕内的世界（视觉、交互、信息与流程）；《从比例到造型》管物理外观（ID）。两本以屏幕内外为界。
- 定位是工程师的设计判断力：看得懂好坏、提得出要求、接得住方案，与设计师和 AI Agent 准确协作；不承诺培养设计师。

## 迁移 Folio 后的契约

对齐家族「静读档」（quiet-reading profile，见 [folio 设计契约]（https://github.com/turlamai-labs/folio/blob/main/design/DESIGN.md））：暖纸底、克制强调色、正文 17px 起、800px 版心上限、三栏断点布局、Ctrl/⌘+K 搜索、章末勘误入口。验收以实际书页为准：`raco folio build && raco folio check` 后按 1440、900、390 px 三档宽度实测。

## 本书验收清单

- 全部源文件 lint 通过（`racket ~/Sync/ZCode/skills/tlai-note/scripts/lint.rkt --mode=format chapters/`）。
- `node build.mjs` 成功生成 `docs/index.html`，目录含四部结构、序章、20 章与三附录，且每个章节文件都有目录链接（Part 正则覆盖全部文件名前缀，前作曾因正则漏章翻车）。
- 深色模式下图表与代码块仍可读；打印样式隐藏导航。
- 章节交叉引用（「第 N 章」）与实际章号一致。
- 审美判断给依据（对比度数值、栅格关系、Fitts 定律）；规范值给档位与适用边界，不编造数据。
