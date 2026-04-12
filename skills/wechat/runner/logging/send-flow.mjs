import {
  createRunContext,
  focusApplication,
  dismissFloatingOverlays,
  searchUserAndOpenChat,
  clickChatInputArea,
  sendTextMessage,
  sendImageMessage,
} from "../lib/operations/index.mjs";

/**
 * 完整发送流程（由 logging 包编排）：聚焦 → 清浮层 → 搜索用户并打开会话 → 发文字（若有）→ 发图片（若有）。
 * @param {object} opts merged CLI + task-config
 * @param {ReturnType<import('./jsonl-logger.mjs').createLogger>} logger
 * @param {'primary' | 'fallback'} mode
 */
export async function executeSendFlow(opts, logger, mode) {
  const ctx = createRunContext(opts, logger, mode);

  await focusApplication(ctx);
  await dismissFloatingOverlays(ctx);
  await searchUserAndOpenChat(ctx);

  if (opts.message || opts.image_path) {
    await clickChatInputArea(ctx);
  }

  if (opts.message) await sendTextMessage(ctx);
  if (opts.image_path) await sendImageMessage(ctx);
}
