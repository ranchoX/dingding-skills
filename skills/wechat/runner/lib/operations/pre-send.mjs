import { keyboard, Key, sleep } from "@nut-tree-fork/nut-js";

/** 文字与图片发送前共用：Tab 次数（仅发图且已有文字时不 Tab） */
export function preSendTabCount(opts, imageBranch) {
  if (imageBranch && opts.message) return 0;
  let tabs = Number(opts.pre_send_tabs) || 0;
  if (opts.tab_before_send) tabs = Math.max(tabs, 1);
  return tabs;
}

export async function typePreSendTabs(mult, n) {
  for (let i = 0; i < n; i++) {
    await keyboard.type(Key.Tab);
    await sleep(220 * mult);
  }
}
