# 第三方开源组件与许可证声明（THIRD_PARTY_LICENSES）

本项目遵循宽松开源许可证复用原则，核心打包产物 **不包含任何 GPL / LGPL / AGPL 强传染协议代码**。

> 说明：在调研阶段曾识别 `fiduswriter/mathml2omml`（LGPL-3.0-or-later）、`Covai-Labs/ace`（AGPL-3.0）、`AcidBurnHen/chatgpt-export-chrome-extension`（GPL-3.0）及依赖 `mathml2omml` 的 `latex-to-omml`（传递 LGPL）。**上述库均已被严格排除，未纳入本项目任何源代码或发布包。**

---

## 一、运行时直接依赖（打包进扩展）

### 1. `@quirekit/math-omml` (`0.5.0`)
- **用途**：将 LaTeX 数学公式纯前端无损转换为 Microsoft Word 原生可编辑 OMML XML（`<m:oMath>` / `<m:oMathPara>`）。
- **传递依赖**：`@quirekit/math` (`0.5.0`, MIT)、`@quirekit/ime` (`0.5.0`, MIT)。
- **许可证**：MIT License
- **来源**：https://github.com/quirekit/quirekit

### 2. `temml` (`0.14.1`)
- **用途**：在纯白省墨打印模式（PDF）中将 LaTeX 公式零字体依赖、离线渲染为浏览器原生标准 MathML。
- **许可证**：MIT License
- **来源**：https://github.com/ronkok/Temml

### 3. `marked` (`18.4.5`)
- **用途**：Markdown 词法/语法解析（供本地 AST 归一化与导出测试使用）。
- **许可证**：MIT License
- **来源**：https://github.com/markedjs/marked

### 4. `jszip` (`3.10.2`)
- **用途**：在浏览器本地打包符合 OpenXML (ECMA-376) 规范的 `.docx` 压缩文档。
- **许可证**：本项目按双许可条款 **明确选择 MIT License**（`MIT OR GPL-3.0-or-later`）。
- **传递依赖**：`pako` (`MIT AND Zlib`)、`lie` (`MIT`)、`readable-stream` (`MIT`)、`immediate` (`MIT`)、`setimmediate` (`MIT`)、`safe-buffer` (`MIT`)、`inherits` (`ISC`)、`isarray` (`MIT`)、`core-util-is` (`MIT`)、`process-nextick-args` (`MIT`)、`string_decoder` (`MIT`)、`util-deprecate` (`MIT`)。
- **来源**：https://github.com/Stuk/jszip

---

## 二、开发与构建工具（不打入最终发布包）

### 5. `esbuild` (`0.28.2`)
- **用途**：本地静态打包 content script 与 popup 脚本为单文件无远程依赖的 Manifest V3 资源。
- **许可证**：MIT License
- **来源**：https://github.com/evanw/esbuild

---

## 三、架构与 DOM 适配调研参考（仅参考公开思路，独立编写实现）

调研时间：2026-12-30（通过 `agent-reach github search` 及公开文档核验）

| 仓库 | 许可证 | 星标/状态 | 参考内容 |
| :--- | :--- | :--- | :--- |
| [`zhu1090093659/deepseek-pp`](https://github.com/zhu1090093659/deepseek-pp) | Apache-2.0 | 1,814★ | DeepSeek Web 扩展架构与对话导出边界设计参考（未拷贝源码） |
| [`agoramachina/deepseek-exporter`](https://github.com/agoramachina/deepseek-exporter) | MIT | 45★ | DeepSeek 消息轮次提取与多格式导出思路参考（未拷贝源码） |
| [`Seokwoooo/lucian-ai-chat-exporter`](https://github.com/Seokwoooo/lucian-ai-chat-exporter) | MIT | 14★ | MV3 多平台（ChatGPT/Gemini）本地导出 UX 参考（未拷贝源码） |
| [`ronkok/Temml`](https://github.com/ronkok/Temml) | MIT | 372★ | TeX → MathML 离线渲染（已作为依赖直接复用） |
| [`dolanmiu/docx`](https://github.com/dolanmiu/docx) | MIT | — | ECMA-376 OOXML 结构对照（本项目直接基于 `jszip` 输出精简原生 OOXML） |

---

## MIT License 通用版权声明

上述 MIT 组件均按原样提供（"AS IS"），不包含任何明示或暗示担保。完整许可证文本见各依赖包 `node_modules/<pkg>/LICENSE`。
