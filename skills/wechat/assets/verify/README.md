# 校验模板（可选）

在 **任务结束前** runner 会截取全屏到 `logs/last-verify-screenshot.png`。

若本目录下存在与 `--verify-template` 一致的 PNG（默认查找 `success.png`），会使用 nut.js 在屏幕上做 **图像模板匹配**。模板应：

- 与当前显示器分辨率、缩放、浅色/深色主题一致
- 尽量小、特征稳定（避免包含动态文字或时间）

无模板且未使用 `--strict-verify` 时，不会判匹配失败，但仍会保存截图便于人工或 Agent 排查。
