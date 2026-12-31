# 第三方开源组件与数据集许可证声明（THIRD_PARTY_LICENSES）

本项目（`xhs-study-quest`，词斩闯关 / 考研四六级冲刺小工具）遵循宽松开源协议复用与零侵权原则，未引入任何 GPL/AGPL 强传染代码或 CC BY-NC 非商用数据集。

---

## 1. 数据集：KyleBing/english-vocabulary
- **仓库地址**：https://github.com/KyleBing/english-vocabulary
- **用途**：提取高考/高中（`gaokao.json`，去重后 3,738 词）、四级（`cet4.json`，去重后 4,542 词）、六级（`cet6.json`，去重后 3,991 词）及考研（`kaoyan.json`，去重后 5,044 词）全部词条，按大小写归一化去重合并为统一词池（7,723 个唯一核心词），并保留精炼词性、核心中文释义与高频搭配短语（同时支持离线「粘贴纯英文单词自动补全释义与短语」）。
- **协议**：BSD 3-Clause License
- **版权声明**：Copyright (c) 2022-2026, KyleBing
- **合规备注（人工复核提示）**：`KyleBing/english-vocabulary` 本身采用 BSD 3-Clause 开源协议，但其 README 注明历史词条源头整理自 `kajweb/dict`（后者未附显式 LICENSE 文件）。因此本项目已刻意剔除例句库仅保留精简词义与短语搭配；若后续月流水规模化商用，建议评估逐步校订或替换为自编/正式授权词典释义以彻底消除上游溯源风险。

```text
BSD 3-Clause License

Copyright (c) 2022-2026, KyleBing

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

---

## 2. 数据集：open-dict-data/ipa-dict
- **仓库地址**：https://github.com/open-dict-data/ipa-dict
- **用途**：为词池匹配标准美式英语 IPA 音标（`data/en_US.txt`，覆盖率 98.6%）。
- **协议**：MIT License
- **版权声明**：Copyright (c) 2016 dohliam

```text
The MIT License (MIT)

Copyright (c) 2016 dohliam

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 3. 架构与规范参考：wenyuanw/xhs-minitool
- **仓库地址**：https://github.com/wenyuanw/xhs-minitool
- **用途**：仅参考小红书小工具离线 ZIP 打包与校验规则（包体 ≤ 10 MiB、解压 ≤ 30 MiB、唯一入口 `index.html`、无外域请求、无内联脚本与行内事件、Chrome 61 / ES2017 兼容基线）；未拷贝其模板源码至运行产物。
- **协议**：MIT License
- **版权声明**：Copyright (c) 2026 wenyuanw

---

## 4. 小红书官方容器规范参考
- **文档入口**：https://miniapp-sandbox.xiaohongshu.com/minitool/guide/llms.txt
- **核对章节**：`h5-zip.md`、`capability-compatibility.md`、`unavailable-capabilities.md`、`platform-api-convention.md`、`platform-api-version.md`、`platform-api-storage.md`、`platform-api-vibrate.md`、`platform-api-save-image.md`、`platform-api-write-temp-file.md`。

---

## 5. 已检索并刻意排除的非商用/不适格来源
- `exam-data/NETEMVocabulary`：词库数据为 **CC BY-NC-SA 4.0（禁止商用）**，已排除。
- `first20hours/google-10000-english`：LICENSE 提示不建议未向 LDC 授权即商用，已排除并删除原始文件。
- `skywind3000/ECDICT`：MIT 开源（Copyright (c) 2025 Linwei），本项目 `v1.1.0` 已采用 `open-dict-data/ipa-dict` 达成 98.6% IPA 音标覆盖，未向运行产物打入 ECDICT 大体积 CSV（仅在调研阶段校验 `ecdict-mini.csv`）。
