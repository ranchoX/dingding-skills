import { keyboard, Key, sleep } from "@nut-tree-fork/nut-js";
import { setClipboardImageFromFile } from "../platform/index.mjs";
import { stepTrace } from "../../logging/step-artifacts.mjs";
import { preSendTabCount, typePreSendTabs } from "./pre-send.mjs";

/**
 * 发送图片消息：将 PNG 写入剪贴板 → Cmd+V → 回车或 Cmd+Return。
 * @param {import('./context.mjs').RunContext} ctx
 */
export async function sendImageMessage(ctx) {
  const { opts, logger, mode, mult, delays: d } = ctx;
  const { image_path, send_cmd_return } = opts;
  if (!image_path) return;

  const tabs = preSendTabCount(opts, true);

  await logger.withStep(mode, "send_image", async () => {
    await sleep(d.beforeSendTextMs * mult);
    await typePreSendTabs(mult, tabs);
    await stepTrace(opts, "before_send_image_paste", {
      note: "即将粘贴图片到当前焦点处",
    });
    await setClipboardImageFromFile(image_path);
    await keyboard.type(Key.LeftSuper, Key.V);
    await sleep(d.afterPasteImageMs * mult);
    if (send_cmd_return) await keyboard.type(Key.LeftSuper, Key.Return);
    else await keyboard.type(Key.Return);
  });
  await sleep(d.afterSendPauseMs * mult);
}
