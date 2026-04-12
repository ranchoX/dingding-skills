import { keyboard, Key, clipboard, sleep } from "@nut-tree-fork/nut-js";
import { activateApplication } from "../platform/index.mjs";
import { stepTrace } from "../../logging/step-artifacts.mjs";

/**
 * 聚焦阿里钉：跳过 / Spotlight / 平台激活（由 mode 与 opts 决定）。
 * @param {import('./context.mjs').RunContext} ctx
 */
export async function focusApplication(ctx) {
  const { opts, logger, mode, mult, delays: d } = ctx;
  const { app_name, skip_open, open_via_spotlight_only } = opts;

  await logger.withStep(mode, "focus_app", async () => {
    if (skip_open) {
      await sleep(d.afterSkipOpenMs * mult);
      return;
    }
    if (mode === "primary") {
      if (open_via_spotlight_only) {
        await openViaSpotlight(app_name, mult);
        await sleep(d.afterFocusMs * mult);
        return;
      }
      await activateApplication(app_name);
      await sleep(d.afterFocusMs * mult);
      return;
    }
    await openViaSpotlight(app_name, mult);
    await sleep(d.afterFocusMs * mult * 1.1);
  });
  await stepTrace(opts, "after_focus", {
    note: "聚焦应用完成（或 skip-open）",
  });
}

async function openViaSpotlight(appName, mult) {
  await keyboard.type(Key.LeftSuper, Key.Space);
  await sleep(450 * mult);
  await clipboard.setContent(appName);
  await sleep(50);
  await keyboard.type(Key.LeftSuper, Key.V);
  await sleep(250 * mult);
  await keyboard.type(Key.Return);
}
