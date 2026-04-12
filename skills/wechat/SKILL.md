---
name: WeChat
description: 通过 Node.js + nut.js 模拟键鼠，向「阿里钉」发消息/图片；用户口语里的「微信」在本机指阿里钉（钉钉），不是腾讯微信。键位流程以 macOS 为主，lib/platform 对各系统做激活与图片剪贴板适配。
---

# WeChat（本机 = 阿里钉）

本技能自动化的是 **阿里钉**（钉钉系客户端）。若用户说「发微信」，在本仓库语境下即 **打开阿里钉并发消息**，不要求安装腾讯微信。

实现位于 `runner/`：**单一 CLI** 串起 **主路径（平台相关的应用激活 + 快捷键搜索）→ 可选失败回退（更长延迟）→ 屏幕截图与可选模板校验**；与系统相关的逻辑集中在 **`lib/platform/`**（激活窗口、图片剪贴板），与 nut 键鼠编排分离。JSONL 写入 `logs/task.log`；失败时写 `logs/last_failure.json` 并将 `runner` 关键文件快照到 `scripts/archive/`。

## 平台与范围

| 层次 | 说明 |
|------|------|
| **nut.js** | 键鼠、截屏、**文字**剪贴板跨平台；具体依赖见 nut 文档。 |
| **`lib/platform/`** | **激活应用**、**图片写入剪贴板**：按 `process.platform` 选用 darwin / win32 / linux 实现。 |
| **`lib/operations/`** | 搜索快捷键、Spotlight 等 **仍按 macOS 阿里钉** 编写（`Key.LeftSuper`、Cmd+Shift+F 等）。在非 macOS 上需自行验证或扩展键位映射。 |

非 macOS 运行时会在 stderr 与 `task.log` 中提示：**激活与发图已走平台适配，整链键位仍以 macOS 为默认**。

## Requirements

- **Node.js 22+**
- 已安装的 **阿里钉**（已登录）；应用名与 `--app-name` 或系统显示名一致。
- **macOS**：发图需可执行 `swift`（Xcode Command Line Tools）；分步截图需「屏幕录制」等权限（见排障）。
- **Windows**：发图依赖 PowerShell + .NET（系统自带）；激活使用 `WScript.Shell.AppActivate`（按窗口标题匹配，不可靠时可 `--skip-open`）。
- **Linux**：发图需 `xclip`（X11）或 `wl-copy`（Wayland）；激活可选 `xdotool`，否则 `--skip-open`。
- 其他 `process.platform`：`lib/platform/unsupported.mjs` 会抛出明确错误，可自行增加适配。

## nut.js 依赖说明

- 本仓库 `package.json` 使用公开 npm 包 **`@nut-tree-fork/nut-js`**（社区维护 fork，便于 `npm install`）。
- 官方 **`@nut-tree/nut-js`** 的预编译二进制可能需 [nut.js 订阅/私有 registry](https://nutjs.dev/docs/installation)；若你改用官方包，请在 `runner/package.json` 自行替换并处理认证。

## Installation

```bash
cd skills/wechat/runner
npm install
```

## Usage

```bash
cd skills/wechat/runner

# 发文字
node run.mjs --name "联系人" --message "你好"

# 发图片（平台相关方式写入剪贴板后再 Ctrl/Cmd+V）
node run.mjs --name "联系人" --image_path="/path/to/image.png"

# 文字 + 图片
node run.mjs --name "联系人" --message "看图" --image_path="./x.png"

# 阿里钉已在前台时可跳过激活
node run.mjs --skip-open --name "联系人" --message "hi"

# 全局搜索快捷键（与旧版一致，macOS）
node run.mjs --search-mode cmd_shift_f --name "联系人" --message "hi"

# 英文系统应用名显示为 DingTalk 等
node run.mjs --app-name "DingTalk" --name "联系人" --message "hi"

# 仅用 Spotlight 打开应用，不走 open -a 激活（macOS）
node run.mjs --open-via-spotlight-only --name "联系人" --message "hi"

# 关闭屏幕校验（仅调试用）
node run.mjs --no-verify --name "联系人" --message "hi"

# 无模板图时默认不判失败；若要求必须存在校验图：
node run.mjs --strict-verify --verify-template success.png --name "联系人" --message "hi"
```

或使用 `npm run send -- ...`（参数需加 `--`）：

```bash
npm run send -- --name "联系人" --message "hi"
```

## Arguments

| Argument | Required | Description |
|----------|----------|-------------|
| `--name` | Yes | 联系人或群名称（与客户端显示一致） |
| `--message` | 至少其一 | 文字 |
| `--image_path` | 至少其一 | 图片路径（PNG 推荐） |
| `--skip-open` | 否 | 不激活应用；须已手动将阿里钉置于最前 |
| `--app-name` | 否 | 激活/Spotlight 使用的应用名，默认 `阿里钉`（各平台语义见 `lib/platform/`） |
| `--open-via-spotlight-only` | 否 | 仅用 Spotlight，不尝试 `open -a`（**macOS**；其他系统行为以 `operations` 为准） |
| `--search-mode` | 否 | `cmd_shift_f`（默认，全局搜索）/ `cmd_f` / `cmd_k`。若 **Cmd+F 只会会话内查找**，请保持默认或显式传 `cmd_shift_f` |
| `--arrow-down-first` | 否 | 粘贴搜索词后先按一次下箭头再回车 |
| `--send-cmd-return` | 否 | 用 Cmd+Return 发送而非回车 |
| `--search-extra-enters` | 否 | 第一次搜索回车后，再按几次 Enter 打开会话；默认 `2`（可在 `task-config.json` 的 `defaultSearchExtraEnters` 修改）。无效果时可试 `3` 或加 `--arrow-down-first` |
| `--tab-before-send` | 否 | 粘贴前多按一次 Tab（等价于 `--pre-send-tabs 1`） |
| `--pre-send-tabs` | 否 | 粘贴文字/图片前连按 Tab 的次数（默认 `0`）；仍无焦点时可试 `2` |
| `--no-click-chat-input` | 否 | 默认会在**主屏底部偏中**点击一次以聚焦输入框；多显示器或不想动鼠标时加此参数关闭 |
| `--no-step-screenshots` | 否 | **默认**会在 `logs/runs/<runId>/` 尝试保存分步全屏 PNG（需系统授予截屏权限）；加此参数可关闭以省磁盘/避免权限提示 |
| `--debug-screenshots` | 否 | 额外写带 `debug_*` 前缀的步骤截图（一般不必，默认已开分步截图） |
| `--skip-search-confirm` | 否 | 不再按额外回车；`--skip-dismiss-search` 为别名 |
| `--no-verify` | 否 | 跳过任务结束时的截屏/模板校验 |
| `--strict-verify` | 否 | 必须存在 `--verify-template` 对应文件，否则失败 |
| `--verify-template` | 否 | 相对 `assets/verify/` 的文件名，默认 `success.png` |
| `--verify-confidence` | 否 | 模板匹配置信度 0–1，默认沿用 nut `screen.config`（约 0.92） |
| `--no-fallback` | 否 | 主路径失败后不执行 Spotlight 回退 |

Note: `--message` 与 `--image_path` 至少提供一个。

## How It Works

1. **聚焦阿里钉（主路径）**：由 `lib/platform` 调用系统能力（如 macOS `open -a`、Windows `AppActivate`、Linux `xdotool`）；可加 `--open-via-spotlight-only`（macOS Spotlight）；失败且未加 `--no-fallback` 时进入 **回退路径**：Spotlight 粘贴应用名并回车，并拉长延迟（见 `task-config.json`）。
2. **清一层 UI**：连按几次 `Esc`，再按所选 **搜索快捷键** 打开全局搜索。
3. **进入会话**：粘贴 `--name`，可选下箭头，**回车**；再按若干次 **回车** 打开聊天（`--search-extra-enters`）。不要用 Esc 关搜索。
4. **发送**：nut 写入文字剪贴板；图片由 `lib/platform` 写入系统剪贴板后再模拟粘贴与回车。
5. **校验**：截全屏；若 `assets/verify/` 下存在模板图则做 **模板匹配**；无模板且未 `--strict-verify` 时跳过断言但保留截图。

## Logs & failure artifacts

- **JSONL**：`skills/wechat/logs/task.log`（每行一条 JSON，含 `runId`、`phase`、`step`、`event`）。
- **单次运行目录**：`skills/wechat/logs/runs/<runId>/`
  - **`argv.json`**：本次命令行参数，便于核对「发错人」时传的 `--name` 等。
  - **`steps.jsonl`**：各关键步骤一条记录（时间、`id`、`note`；若开启截图则含 `screenshot` 路径或 `error`）。**不依赖屏幕权限也会写入**，用于复盘流程。
  - **分步 PNG**（**默认开启**）：多数步骤会尝试保存 `01_xxx.png` 等（需系统截屏权限）；可用 **`--no-step-screenshots`** 关闭。重点看 **`after_paste_contact_name`**：已粘贴联系人名、尚未第一次回车，可核对是否搜到正确对象。另可加 **`--debug-screenshots`** 多一组 `debug_*` 截图。
- **失败**：`skills/wechat/logs/last_failure.json`；并将 `runner` 内关键文件复制到 `skills/wechat/scripts/archive/runner-snapshot-<时间戳>/`。
- **Agent 迭代**：根据 `last_failure.json`、`logs/runs/<runId>/` 与 `task.log` 修改 `runner` 后重跑。

## 排障

- **脚本 exit 0 但聊天里没有消息**：常见是 **焦点仍在搜索/列表，未进底部输入框**。默认会在打开会话后 **点击主屏底部**（见 `task-config.json` 的 `chatInputClickOffsetFromBottom`）再粘贴；若仍不行：试 `--pre-send-tabs 2`、或 `--search-extra-enters 3 --arrow-down-first`、或换 `--search-mode cmd_k`。也可用 `--debug-screenshots` 看界面。
- **macOS** `open -a` 找不到应用：终端执行 `open -a "阿里钉"`，按本机真实名称调整 `--app-name`。
- **辅助功能**：须为运行 Node 的终端/IDE 开启系统「辅助功能」类权限（名称因 OS 而异）。
- **图片粘贴失败**：确认路径为有效 PNG；或先仅用 `--message` 验证流程；并确认当前 OS 下 `lib/platform` 所列依赖已满足。
- **校验总失败**：在 `assets/verify/` 放置与当前分辨率/主题匹配的局部截图模板，或暂时 `--no-verify`。

## File Structure

```
wechat/
├── SKILL.md
├── assets/verify/          # 校验模板图（可选 success.png）
├── logs/                   # task.log、last_failure.json、runs/<runId>/（argv、steps.jsonl、可选分步 PNG）
├── scripts/archive/        # 失败时的 runner 快照
└── runner/
    ├── package.json
    ├── task-config.json    # 延迟等共用配置（主路径与回退）
    ├── run.mjs             # CLI 入口
    ├── logging/            # JSONL、分步产物、send-flow 编排
    └── lib/
        ├── platform/       # 按 OS：激活应用、图片剪贴板（darwin/win32/linux/unsupported）
        ├── operations/     # nut 编排：聚焦/清浮层、搜索会话、发文字/图片
        ├── verify/
        ├── archive/
        ├── nut-setup.mjs
        └── paths.mjs
```
