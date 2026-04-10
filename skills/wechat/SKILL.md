---
name: WeChat
description: macOS 上通过 pyautogui 模拟键盘，向「阿里钉」发消息/图片。用户口语里的「微信」在本机指阿里钉（钉钉），不是腾讯微信。
---

# WeChat（本机 = 阿里钉）

本技能自动化的是 **阿里钉**（钉钉系客户端）。若用户说「发微信」，在本仓库语境下即 **打开阿里钉并发消息**，不要求安装腾讯微信。

## Features

- 优先用 **AppleScript** 将「阿里钉」置前，失败再 **Spotlight**
- 搜索联系人/群并发文字或图片；搜索快捷键与发送键可配置

## Requirements

- macOS
- Python 3.x
- 已安装并可 Spotlight 搜到的 **阿里钉**（已登录）

## Dependencies

```bash
pip install pyautogui pyperclip pyperclipimg
```

## Usage

```bash
cd scripts

# Send text message
python3 wechat_send.py --name "Contact Name" --message "Message content"

# Send image
python3 wechat_send.py --name "Contact Name" --image_path="/path/to/image.png"

# Send both message and image
python3 wechat_send.py --name "Contact Name" --message "Check this out" --image_path="test.png"

# 阿里钉已打开且在前台时，可跳过激活步骤
python3 wechat_send.py --skip-open --name "联系人" --message "hi"

# 若 Cmd+F 只会「会话内查找」，可换全局搜索快捷键（视你在偏好设置里配置而定）
python3 wechat_send.py --search-mode cmd_shift_f --name "联系人" --message "hi"

# AppleScript 里应用名与菜单不一致时（如英文系统显示 DingTalk）
python3 wechat_send.py --app-name "DingTalk" --name "联系人" --message "hi"
```

## Arguments

| Argument | Required | Description |
|----------|----------|-------------|
| `--name` | Yes | 联系人或群名称（与客户端显示一致） |
| `--message` | 至少其一 | 文字 |
| `--image_path` | 至少其一 | 图片路径 |
| `--skip-open` | 否 | 不激活应用；须已手动将阿里钉置于最前 |
| `--app-name` | 否 | AppleScript/Spotlight 使用的应用名，默认 `阿里钉` |
| `--open-via-spotlight-only` | 否 | 仅用 Spotlight，不尝试 AppleScript |
| `--search-mode` | 否 | `cmd_f`（默认）/ `cmd_shift_f` / `cmd_k` |
| `--arrow-down-first` | 否 | 粘贴搜索词后先按一次下箭头再回车 |
| `--send-cmd-return` | 否 | 用 Cmd+Return 发送而非回车 |
| `--search-extra-enters` | 否 | 第一次搜索回车后，再按几次 **Enter** 打开会话，默认 `1` |
| `--skip-search-confirm` | 否 | 不再按额外回车（仅调试用）；`--skip-dismiss-search` 仍可用作别名 |

Note: `--message` 与 `--image_path` 至少提供一个。

## How It Works

1. **聚焦阿里钉**：先 `osascript` 执行 `tell application "<app-name>" to activate`；失败则用 Spotlight 搜索同一应用名（可用 `--app-name` 覆盖）
2. **清一层 UI**：连按几次 `Esc`，尽量退出会话内查找等浮层，再按所选 **搜索快捷键** 打开全局搜索
3. **进入会话**：粘贴 `--name`，可选下箭头选中首条，**回车**；再用若干次 **回车** 确认并打开聊天（默认多按 1 次，可用 `--search-extra-enters` 调整）。**不要用 Esc 关搜索**，否则会取消选人、进不了会话。
4. **发送**：焦点进输入框后粘贴内容并回车（或 `--send-cmd-return`）

运行时在 **stderr** 会打印简要步骤，便于对照屏幕排查。

## 排障

- AppleScript 报错找不到应用：在终端执行 `osascript -e 'tell application "阿里钉" to activate'`，把报错里的名称改成你本机真实应用名，并传给 `--app-name`
- 能打开搜索但进错会话：加 `--arrow-down-first` 试一次，或确认联系人名称与列表完全一致
- 消息粘贴在搜索框里：说明还没用回车把会话打开、焦点仍在搜索框；可加大 `--search-extra-enters`（例如 `2`），或加 `--arrow-down-first` 先选中联系人再回车
- 若回车后进的是「综合」里的文档而非会话：加 `--arrow-down-first` 或用键盘切到「联系人」类结果再回车（视客户端交互）

## Important Notes

- **辅助功能**：须为终端/IDE 开启「系统设置 → 隐私与安全性 → 辅助功能」
- 阿里钉须已登录；`--name` 须与客户端里显示的联系人/群名一致
- 发送过程中请勿操作键鼠，以免打乱自动化步骤

## File Structure

```
wechat-skill/
├── SKILL.md              # This documentation
├── scripts/
│   └── wechat_send.py    # Main script
```
