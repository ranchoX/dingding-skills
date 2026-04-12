import { execFile, spawn } from "child_process";
import { readFile } from "fs/promises";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

/**
 * Wayland：将 PNG 写入剪贴板（依赖 wl-clipboard）。
 * @param {string} filePath
 */
async function wlCopyImagePng(filePath) {
  const buf = await readFile(filePath);
  return new Promise((resolve, reject) => {
    const child = spawn("wl-copy", ["--type", "image/png"], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    let err = "";
    child.stderr?.on("data", (c) => {
      err += c.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(err || `wl-copy exit ${code}`));
    });
    child.stdin.write(buf);
    child.stdin.end();
  });
}

/**
 * 尝试用 xdotool 按窗口名激活（需已安装 xdotool，且窗口标题能匹配）。
 * @param {string} appName
 */
export async function activateApplication(appName) {
  try {
    await execFileAsync(
      "xdotool",
      ["search", "--limit", "1", "--name", appName, "windowactivate"],
      { timeout: 15000 },
    );
  } catch (e) {
    const stderr = e?.stderr?.toString?.() || "";
    throw new Error(
      `activateApplication failed: ${stderr || e?.message || e}（可安装 xdotool 或改用 --skip-open）`,
    );
  }
}

/**
 * X11：`xclip`；Wayland：优先 `wl-copy`，失败再试 `xclip`（部分环境 XWayland 仍可用）。
 * @param {string} filePath
 */
export async function setClipboardImageFromFile(filePath) {
  const errors = [];

  if (process.env.WAYLAND_DISPLAY) {
    try {
      await wlCopyImagePng(filePath);
      return;
    } catch (e) {
      errors.push(`wl-copy: ${e?.message || e}`);
    }
  }

  try {
    await execFileAsync(
      "xclip",
      ["-selection", "clipboard", "-t", "image/png", "-i", filePath],
      { timeout: 15000 },
    );
    return;
  } catch (e) {
    errors.push(`xclip: ${e?.message || e}`);
  }

  if (!process.env.WAYLAND_DISPLAY) {
    try {
      await wlCopyImagePng(filePath);
      return;
    } catch (e) {
      errors.push(`wl-copy: ${e?.message || e}`);
    }
  }

  throw new Error(
    `Linux 图片剪贴板失败（${errors.join("；")}）。请安装 xclip（X11）或 wl-clipboard（Wayland），或仅发文字。`,
  );
}
