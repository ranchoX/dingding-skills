import argparse
import subprocess
import sys
from time import sleep

import pyautogui
import pyperclip
import pyperclipimg

# Delay between pyautogui actions (seconds)
pyautogui.PAUSE = 0.05


def log(msg: str) -> None:
    print(msg, file=sys.stderr)


def try_activate_app(app_name: str) -> bool:
    """Bring app to front via AppleScript (more reliable than Spotlight)."""
    r = subprocess.run(
        ["osascript", "-e", f'tell application "{app_name}" to activate'],
        capture_output=True,
        text=True,
    )
    if r.returncode != 0:
        log(f"activate via AppleScript failed ({r.returncode}): {r.stderr.strip()}")
        return False
    return True


def open_via_spotlight(app_name: str) -> None:
    """Launch or focus app via Spotlight (paste app display name)."""
    pyautogui.hotkey("command", "space", interval=0.1)
    sleep(0.45)
    pyperclip.copy(app_name)
    pyautogui.hotkey("command", "v")
    sleep(0.25)
    pyautogui.press("enter")


def open_ali_ding(app_name: str, *, prefer_spotlight: bool) -> None:
    """Focus 阿里钉: AppleScript first unless user forces Spotlight-only."""
    if prefer_spotlight:
        open_via_spotlight(app_name)
        return
    if not try_activate_app(app_name):
        log("falling back to Spotlight …")
        open_via_spotlight(app_name)


def press_search_hotkey(mode: str) -> None:
    if mode == "cmd_f":
        pyautogui.hotkey("command", "f")
    elif mode == "cmd_shift_f":
        pyautogui.hotkey("command", "shift", "f")
    elif mode == "cmd_k":
        pyautogui.hotkey("command", "k")
    else:
        raise ValueError(f"unknown search mode: {mode}")


def dismiss_overlays() -> None:
    """Close in-chat find / modals so Cmd+F hits global search (best effort)."""
    for _ in range(3):
        pyautogui.press("escape")
        sleep(0.12)


def confirm_open_chat_from_search(*, extra_enters: int) -> None:
    """
    全局搜索里选中用户/会话要靠回车打开，不要用 Esc（Esc 会取消搜索、进不了聊天）。
    第一次回车已在 paste 名之后；这里再按若干次回车，把焦点送进会话输入区。
    """
    if extra_enters <= 0:
        return
    sleep(1.0)
    for i in range(extra_enters):
        pyautogui.press("enter")
        sleep(0.5 if i < extra_enters - 1 else 0.55)


def search_friend(
    name: str,
    *,
    search_mode: str,
    arrow_down_first: bool,
    skip_search_confirm: bool,
    search_extra_enters: int,
) -> None:
    """
    Search for a contact by name (global search).

    Requires 阿里钉 focused. Uses configurable shortcut; DingTalk may use
    session find for Cmd+F when a chat is open — dismiss_overlays helps.
    """
    dismiss_overlays()
    sleep(0.25)
    press_search_hotkey(search_mode)
    sleep(0.45)
    pyautogui.hotkey("command", "a")
    sleep(0.08)
    pyperclip.copy(name)
    pyautogui.hotkey("command", "v")
    sleep(1.1)
    if arrow_down_first:
        pyautogui.press("down")
        sleep(0.2)
    pyautogui.press("enter")
    if not skip_search_confirm and search_extra_enters > 0:
        log(f"confirm search / open chat (Enter x{search_extra_enters}) …")
        confirm_open_chat_from_search(extra_enters=search_extra_enters)


def send_message(message: str, *, send_cmd_return: bool) -> None:
    """Paste into input and send."""
    sleep(0.35)
    pyperclip.copy(message)
    pyautogui.hotkey("command", "v")
    sleep(0.85)
    if send_cmd_return:
        pyautogui.hotkey("command", "return")
    else:
        pyautogui.press("enter")


def send_image(image_path: str, *, send_cmd_return: bool) -> None:
    pyperclipimg.copy(image_path)
    pyautogui.hotkey("command", "v")
    sleep(0.55)
    if send_cmd_return:
        pyautogui.hotkey("command", "return")
    else:
        pyautogui.press("enter")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Send messages via 阿里钉 (DingTalk; 用户说「微信」常指本客户端)"
    )
    parser.add_argument(
        "--name",
        type=str,
        required=True,
        help="Contact or group name (as shown in 阿里钉)",
    )
    parser.add_argument("--message", type=str, required=False, help="Text message")
    parser.add_argument("--image_path", type=str, required=False, help="Image path")
    parser.add_argument(
        "--skip-open",
        action="store_true",
        help="Do not activate app; 阿里钉 must already be frontmost",
    )
    parser.add_argument(
        "--app-name",
        type=str,
        default="阿里钉",
        help='Application name for AppleScript / Spotlight (default: "阿里钉")',
    )
    parser.add_argument(
        "--open-via-spotlight-only",
        action="store_true",
        help="Only use Spotlight, do not try AppleScript activate",
    )
    parser.add_argument(
        "--search-mode",
        choices=("cmd_f", "cmd_shift_f", "cmd_k"),
        default="cmd_f",
        help="Global search shortcut (if Cmd+F only searches inside chat, try cmd_shift_f or cmd_k)",
    )
    parser.add_argument(
        "--arrow-down-first",
        action="store_true",
        help="After pasting name, press Down once before Enter (some UIs need it)",
    )
    parser.add_argument(
        "--send-cmd-return",
        action="store_true",
        help="Send with Cmd+Return instead of Enter",
    )
    parser.add_argument(
        "--skip-search-confirm",
        action="store_true",
        help="Do not send extra Enter(s) after first search Enter (debug only)",
    )
    parser.add_argument(
        "--skip-dismiss-search",
        action="store_true",
        help=argparse.SUPPRESS,
    )
    parser.add_argument(
        "--search-extra-enters",
        type=int,
        default=1,
        metavar="N",
        help="After first Enter on search, press Enter N more times to open chat (default: 1)",
    )
    arguments = vars(parser.parse_args())

    if not arguments.get("message") and not arguments.get("image_path"):
        parser.error("At least one of --message or --image_path is required")

    if not arguments.get("skip_open"):
        log(f"focus app: {arguments['app_name']!r} …")
        open_ali_ding(
            arguments["app_name"],
            prefer_spotlight=arguments["open_via_spotlight_only"],
        )
        sleep(2.8)
    else:
        sleep(0.6)

    log(f"search: {arguments['name']!r} (mode={arguments['search_mode']}) …")
    skip_confirm = arguments["skip_search_confirm"] or arguments["skip_dismiss_search"]
    extra = max(0, arguments["search_extra_enters"])
    search_friend(
        arguments["name"],
        search_mode=arguments["search_mode"],
        arrow_down_first=arguments["arrow_down_first"],
        skip_search_confirm=skip_confirm,
        search_extra_enters=0 if skip_confirm else extra,
    )
    sleep(0.9)

    if arguments.get("message"):
        log("send text …")
        send_message(arguments["message"], send_cmd_return=arguments["send_cmd_return"])
        sleep(0.8)

    if arguments.get("image_path"):
        log("send image …")
        send_image(arguments["image_path"], send_cmd_return=arguments["send_cmd_return"])
        sleep(0.8)


if __name__ == "__main__":
    main()
