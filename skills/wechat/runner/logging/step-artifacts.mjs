import { appendFileSync, mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { screen, saveImage } from "@nut-tree-fork/nut-js";
import { LOG_DIR } from "../lib/paths.mjs";

function runDir(optsOrId) {
  const id = typeof optsOrId === "string" ? optsOrId : optsOrId?.runId;
  if (!id) throw new Error("runDir: missing runId");
  return join(LOG_DIR, "runs", id);
}

/**
 * 是否尝试保存分步截图（需 macOS 屏幕录制权限）。
 * @param {object} opts
 */
function wantScreenshot(opts) {
  return !!(opts?.step_screenshots || opts?.debug_screenshots);
}

/**
 * 写入一条步骤记录（不依赖截图权限）。
 * @param {object} opts
 * @param {string} id
 * @param {object} [extra]
 */
export function recordStep(opts, id, extra = {}) {
  if (!opts?.runId) return;
  const dir = runDir(opts);
  mkdirSync(dir, { recursive: true });
  const line =
    JSON.stringify({
      ts: new Date().toISOString(),
      id,
      ...extra,
    }) + "\n";
  appendFileSync(join(dir, "steps.jsonl"), line, "utf8");
}

/**
 * 记录一步并可选全屏截图；截图失败只记 error，不抛错。
 * @param {object} opts
 * @param {string} id 步骤 id，用作文件名片段
 * @param {{ note?: string, capture?: boolean }} [meta] capture 为 false 时仅记文字
 */
export async function stepTrace(opts, id, meta = {}) {
  const { note = "", capture = true } = meta;
  if (!opts?.runId) return;

  const dir = runDir(opts);
  mkdirSync(dir, { recursive: true });

  const wantPng = wantScreenshot(opts);
  const willTryPng = capture && wantPng;
  let screenshot = null;
  let error = null;

  if (willTryPng) {
    try {
      opts._captureIndex = (opts._captureIndex ?? 0) + 1;
      const filename = `${String(opts._captureIndex).padStart(2, "0")}_${id}.png`;
      const filePath = join(dir, filename);
      const cap = await screen.capture();
      await saveImage(cap, filePath);
      screenshot = filePath;
      console.error(`[wechat-runner] step screenshot → ${filePath}`);
    } catch (e) {
      error = String(e?.message || e);
      console.error(
        `[wechat-runner] step ${id} 截图失败: ${error}（「系统设置 → 隐私与安全性 → 屏幕录制」授权终端/IDE）`,
      );
    }
  }

  recordStep(opts, id, {
    note,
    screenshot,
    error,
    captureRequested: willTryPng,
    ...(capture && !wantPng
      ? {
          screenshotHint:
            "本运行未尝试分步截图（例如使用了 --no-step-screenshots）。默认会保存 PNG；若仍无文件请检查「系统设置 → 屏幕录制」是否授权终端/IDE",
        }
      : {}),
    ...(willTryPng && !screenshot && error
      ? { screenshotHint: "已尝试截图但失败，见 error 字段（多为未授权屏幕录制）" }
      : {}),
  });
}

/**
 * 兼容旧参数 --debug-screenshots，文件名带 debug_ 前缀。
 * @param {object} opts
 * @param {string} label
 */
export async function debugScreenshot(opts, label) {
  await stepTrace(opts, `debug_${label}`, {
    note: "legacy --debug-screenshots",
  });
}

/**
 * 每次运行落盘 argv，便于对照「发错人」时的参数。
 * @param {string} runId
 * @param {object} rawArgv parseArgv 结果
 */
export function initRunArtifacts(runId, rawArgv) {
  const dir = runDir(runId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "argv.json"),
    JSON.stringify({ ts: new Date().toISOString(), argv: rawArgv }, null, 2),
    "utf8",
  );
}
