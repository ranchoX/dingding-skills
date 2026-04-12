import { keyboard, Key, clipboard, sleep } from "@nut-tree-fork/nut-js";
import { stepTrace } from "../../logging/step-artifacts.mjs";
import { preSendTabCount, typePreSendTabs } from "./pre-send.mjs";

/**
 * 发送文字消息：写入剪贴板 → Cmd+V → 回车或 Cmd+Return。
 * @param {import('./context.mjs').RunContext} ctx
 */
export async function sendTextMessage(ctx) {
  const { opts, logger, mode, mult, delays: d } = ctx;
  const { message, send_cmd_return } = opts;
  if (!message) return;

  const tabs = preSendTabCount(opts, false);

  await logger.withStep(mode, "send_text", async () => {
    await sleep(d.beforeSendTextMs * mult);
    await typePreSendTabs(mult, tabs);
    await stepTrace(opts, "before_send_text_paste", {
      note: "即将把消息粘贴到当前焦点处",
    });
    await clipboard.setContent(message);
    await keyboard.type(Key.LeftSuper, Key.V);
    await sleep(d.afterPasteMessageMs * mult);
    if (send_cmd_return) await keyboard.type(Key.LeftSuper, Key.Return);
    else await keyboard.type(Key.Return);
  });
  await sleep(d.afterSendPauseMs * mult);
}
