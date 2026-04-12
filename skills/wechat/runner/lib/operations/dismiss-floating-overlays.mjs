import { keyboard, Key, sleep } from "@nut-tree-fork/nut-js";
import { stepTrace } from "../../logging/step-artifacts.mjs";

/**
 * 连按 Esc，尽量退出会话内查找等浮层。
 * @param {import('./context.mjs').RunContext} ctx
 */
export async function dismissFloatingOverlays(ctx) {
  const { opts, logger, mode, mult, delays: d } = ctx;
  const n = opts.config.dismissEscCount ?? 3;
  const pause = (d.dismissEscPauseMs ?? 120) * mult;

  await logger.withStep(mode, "dismiss_ui", async () => {
    for (let i = 0; i < n; i++) {
      await keyboard.type(Key.Escape);
      await sleep(pause);
    }
  });
  await stepTrace(opts, "after_dismiss_esc", {
    note: "已连按 Esc 清理浮层",
  });
}
