import {
  keyboard,
  Key,
  clipboard,
  sleep,
} from "@nut-tree-fork/nut-js";
import { stepTrace } from "../../logging/step-artifacts.mjs";

async function pressSearchHotkey(searchMode) {
  if (searchMode === "cmd_f") await keyboard.type(Key.LeftSuper, Key.F);
  else if (searchMode === "cmd_shift_f")
    await keyboard.type(Key.LeftSuper, Key.LeftShift, Key.F);
  else if (searchMode === "cmd_k") await keyboard.type(Key.LeftSuper, Key.K);
  else throw new Error(`unknown search mode: ${searchMode}`);
}

/**
 * 搜索用户（联系人/群名）并打开会话：全局搜索 → 粘贴名称 → 回车 → 可选额外回车确认。
 * @param {import('./context.mjs').RunContext} ctx
 */
export async function searchUserAndOpenChat(ctx) {
  const { opts, logger, mode, mult, delays: d } = ctx;
  const {
    name,
    search_mode,
    arrow_down_first,
    search_extra_enters,
    skip_search_confirm,
  } = opts;

  await logger.withStep(mode, "global_search", async () => {
    await sleep(250 * mult);
    await pressSearchHotkey(search_mode);
    await sleep(d.afterSearchHotkeyMs * mult);
    await stepTrace(opts, "after_search_hotkey", {
      note: "已按全局搜索快捷键，搜索框应出现",
    });
    await keyboard.type(Key.LeftSuper, Key.A);
    await sleep(d.afterSelectAllMs * mult);
    await clipboard.setContent(name);
    await keyboard.type(Key.LeftSuper, Key.V);
    await sleep(d.afterPasteNameMs * mult);
    await stepTrace(opts, "after_paste_contact_name", {
      note:
        "已粘贴联系人名、尚未第一次回车：请对照截图是否搜到正确对象（发错人多发生在此步之后）",
    });
    if (arrow_down_first) {
      await keyboard.type(Key.Down);
      await sleep(200 * mult);
      await stepTrace(opts, "after_arrow_select_first_result", {
        note: "已按下方向键（--arrow-down-first）",
      });
    }
    await keyboard.type(Key.Return);
  });

  const extra = skip_search_confirm
    ? 0
    : Math.max(0, Number(search_extra_enters) || 0);
  if (extra > 0) {
    await logger.withStep(mode, "confirm_open_chat", async () => {
      await sleep(d.beforeExtraEntersPauseMs * mult);
      for (let i = 0; i < extra; i++) {
        await keyboard.type(Key.Return);
        await sleep(
          d.betweenExtraEnterMs * mult * (i < extra - 1 ? 1 : 1.1),
        );
      }
    });
  }

  const settle = d.afterOpenChatSettleMs ?? 1800;
  await sleep(settle * mult);
  await stepTrace(opts, "after_open_chat_settle", {
    note: "已尝试打开会话并等待 settle，即将点击输入区/粘贴消息",
  });
}
