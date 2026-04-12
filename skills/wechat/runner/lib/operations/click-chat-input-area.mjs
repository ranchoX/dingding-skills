import { sleep, screen, mouse, straightTo, Button } from "@nut-tree-fork/nut-js";
import { stepTrace } from "../../logging/step-artifacts.mjs";

/**
 * 在屏幕底部偏中点击，尝试把焦点放进会话输入框（钉钉系常需先点输入区再粘贴）。
 * @param {import('./context.mjs').RunContext} ctx
 */
export async function clickChatInputArea(ctx) {
  const { opts, logger, mode, mult } = ctx;
  if (!opts.click_chat_input) {
    await stepTrace(opts, "click_chat_input_skipped", {
      note: "未点击输入区（--no-click-chat-input）",
      capture: false,
    });
    return;
  }

  const offset =
    opts.config.chatInputClickOffsetFromBottom ?? 110;

  await logger.withStep(mode, "click_chat_input", async () => {
    const w = await screen.width();
    const h = await screen.height();
    const x = Math.floor(w / 2);
    const y = Math.max(40, h - offset);
    await mouse.move(straightTo({ x, y }));
    await sleep(150 * mult);
    await mouse.click(Button.LEFT);
    await sleep(450 * mult);
  });
  await stepTrace(opts, "after_click_chat_input", {
    note: "已在主屏底部点击以尝试聚焦输入框（可用 --no-click-chat-input 关闭）",
  });
}
