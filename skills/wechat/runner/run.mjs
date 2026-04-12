#!/usr/bin/env node
import crypto from "crypto";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { CONFIG_PATH, LAST_FAILURE_FILE, LOG_DIR } from "./lib/paths.mjs";
import {
  initRunArtifacts,
  createLogger,
  executeSendFlow,
} from "./logging/index.mjs";
import { configureNut } from "./lib/nut-setup.mjs";
import { runVerify } from "./lib/verify/index.mjs";
import { archiveRunnerSnapshot } from "./lib/archive/index.mjs";
import { getPlatform } from "./lib/platform/index.mjs";

function parseArgv(argv) {
  const out = {};
  const a = argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (!x.startsWith("--")) continue;
    const key = x.slice(2).replace(/-/g, "_");
    const next = a[i + 1];
    if (next == null || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

function loadBaseConfig() {
  return JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
}

function buildOpts(raw) {
  const base = loadBaseConfig();
  const se = raw.search_extra_enters;
  const defaultExtra =
    base.defaultSearchExtraEnters !== undefined
      ? base.defaultSearchExtraEnters
      : 2;
  return {
    config: {
      ...base,
      delays: { ...base.delays },
    },
    name: raw.name,
    message: raw.message,
    image_path: raw.image_path,
    app_name: raw.app_name ?? "阿里钉",
    skip_open: !!raw.skip_open,
    open_via_spotlight_only: !!raw.open_via_spotlight_only,
    /** 阿里钉上 Cmd+F 常为会话内查找；默认用全局搜索 Cmd+Shift+F */
    search_mode: raw.search_mode ?? "cmd_shift_f",
    arrow_down_first: !!raw.arrow_down_first,
    send_cmd_return: !!raw.send_cmd_return,
    search_extra_enters: se !== undefined ? Number(se) : defaultExtra,
    tab_before_send: !!raw.tab_before_send,
    pre_send_tabs:
      raw.pre_send_tabs !== undefined ? Number(raw.pre_send_tabs) : 0,
    /** 发送前在屏幕底部点击以聚焦输入框；--no-click-chat-input 可关闭 */
    click_chat_input: !raw.no_click_chat_input,
    skip_search_confirm: !!(raw.skip_search_confirm || raw.skip_dismiss_search),
    no_verify: !!raw.no_verify,
    strict_verify: !!raw.strict_verify,
    no_fallback: !!raw.no_fallback,
    verify_template: raw.verify_template,
    verify_confidence:
      raw.verify_confidence !== undefined
        ? Number(raw.verify_confidence)
        : undefined,
    debug_screenshots: !!raw.debug_screenshots,
    /** 默认开启分步 PNG；--no-step-screenshots 关闭（需 macOS 屏幕录制权限） */
    step_screenshots: raw.no_step_screenshots ? false : true,
  };
}

function validate(opts) {
  if (!opts.name) {
    console.error("error: --name is required");
    process.exit(1);
  }
  if (!opts.message && !opts.image_path) {
    console.error("error: at least one of --message or --image_path is required");
    process.exit(1);
  }
}

async function main() {
  const raw = parseArgv(process.argv);
  const opts = buildOpts(raw);
  validate(opts);

  configureNut();
  const runId = crypto.randomUUID();
  opts.runId = runId;
  initRunArtifacts(runId, raw);
  const logger = createLogger(runId);
  logger.append({ phase: "orchestrator", step: "run", event: "start", argv: raw });

  const plat = getPlatform();
  if (plat !== "darwin") {
    logger.append({
      phase: "orchestrator",
      step: "run",
      event: "platform_notice",
      platform: plat,
      note:
        "lib/platform 已按 OS 处理激活与图片剪贴板；全局搜索/Spotlight 键位仍以 macOS 阿里钉为主。",
    });
    console.error(
      `[wechat-runner] 当前平台=${plat}：键位与搜索流程主要针对 macOS，请在目标系统验证或扩展 lib/operations。`,
    );
  }

  let sendOk = false;
  let lastSendError = "";

  try {
    await logger.withStep("orchestrator", "primary", async () => {
      await executeSendFlow(opts, logger, "primary");
    });
    sendOk = true;
  } catch (e) {
    lastSendError = String(e?.message || e);
    logger.append({
      phase: "orchestrator",
      step: "primary",
      event: "failed",
      error: lastSendError,
    });
  }

  if (!sendOk && !opts.no_fallback) {
    try {
      await logger.withStep("orchestrator", "fallback", async () => {
        await executeSendFlow(opts, logger, "fallback");
      });
      sendOk = true;
      lastSendError = "";
    } catch (e) {
      lastSendError = String(e?.message || e);
      logger.append({
        phase: "orchestrator",
        step: "fallback",
        event: "failed",
        error: lastSendError,
      });
    }
  }

  const verifyResult = await runVerify(opts, logger);
  const success = sendOk && verifyResult.ok;

  logger.append({
    phase: "orchestrator",
    step: "run",
    event: "end",
    success,
    sendOk,
    verifyOk: verifyResult.ok,
  });

  if (!success) {
    const payload = {
      runId,
      ts: new Date().toISOString(),
      sendOk,
      verifyOk: verifyResult.ok,
      lastSendError: lastSendError || null,
      verifyError: verifyResult.error || null,
      screenshot: verifyResult.screenshot || null,
      argv: raw,
    };
    writeFileSync(LAST_FAILURE_FILE, JSON.stringify(payload, null, 2), "utf8");

    let archivePath = null;
    try {
      archivePath = archiveRunnerSnapshot();
      logger.append({
        phase: "orchestrator",
        step: "archive",
        path: archivePath,
      });
    } catch (e) {
      logger.append({
        phase: "orchestrator",
        step: "archive",
        ok: false,
        error: String(e?.message || e),
      });
    }

    console.error(
      `[wechat-runner] failed runId=${runId} last_failure=${LAST_FAILURE_FILE}`,
    );
    console.error(`[wechat-runner] run artifacts: ${join(LOG_DIR, "runs", runId)}`);
    process.exit(1);
  }

  console.error(`[wechat-runner] ok runId=${runId}`);
  console.error(`[wechat-runner] run artifacts: ${join(LOG_DIR, "runs", runId)}`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
