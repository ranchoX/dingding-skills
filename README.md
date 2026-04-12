# WeChat Skill（阿里钉自动化）

在 macOS 上用 **Node.js 22+** 与 **nut.js**（`@nut-tree-fork/nut-js`）驱动键鼠，向 **阿里钉** 发文字/图片。口语里的「微信」在本技能中指 **阿里钉**，不是腾讯微信。

本仓库遵循 [Agent Skills 规范](https://agentskills.io/specification)，可在 Claude Code、Codex CLI 等环境中使用。

## 安装

### Marketplace

```bash
/plugin marketplace add huangdijia/wechat-skills
/plugin install wechat@wechat-skills
```

### 本地 / Codex CLI

将 `skills/` 拷到 Codex skills 目录（常见为 `~/.codex/skills`）。

### Runner

```bash
cd skills/wechat/runner
npm install
```

说明：公开 npm 使用 `@nut-tree-fork/nut-js`。若改用官方 `@nut-tree/nut-js` 预编译包，见 [nut.js 安装说明](https://nutjs.dev/docs/installation)（可能需订阅或私有 registry）。

## 环境要求

- macOS 12+
- Node.js 22+
- 已登录的阿里钉客户端
- 为 **运行 Node 的终端或 IDE** 打开「系统设置 → 隐私与安全性 → **辅助功能**」

## 用法

详见 [skills/wechat/SKILL.md](skills/wechat/SKILL.md)。示例：

```bash
cd skills/wechat/runner
node run.mjs --name "联系人" --message "你好"
```

## 能力

- 按名称搜索联系人/群并发送文字
- 发送本地图片（macOS 剪贴板）
- 主路径失败时 Spotlight 回退；任务结束可截屏 + 可选模板校验

自动化执行时请勿操作键鼠。
