# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

This is a Claude Code / Codex CLI Agent Skills plugin for automating WeChat messaging on macOS. The entire product is a single Python script at `skills/wechat/scripts/wechat_send.py`.

### Important caveats

- **macOS-only runtime**: The script uses macOS-specific GUI automation (Spotlight, Cmd hotkeys via `pyautogui`). It **cannot** run end-to-end on Linux. On Linux, you can only perform static analysis (lint, type-check, import verification).
- **`python3-tk` required on Linux**: `pyautogui` requires `python3-tk` to import successfully on Linux. This is installed as a system dependency (`sudo apt-get install -y python3-tk python3-dev`).

### Lint / Type-check / Validation commands

| Check | Command |
|---|---|
| Lint (flake8) | `python3 -m flake8 skills/wechat/scripts/wechat_send.py` |
| Type check (mypy) | `python3 -m mypy --ignore-missing-imports skills/wechat/scripts/wechat_send.py` |
| Syntax check | `python3 -m py_compile skills/wechat/scripts/wechat_send.py` |
| Import check | `python3 -c "import pyperclip; import pyautogui; import pyperclipimg"` |
| CLI help | `python3 skills/wechat/scripts/wechat_send.py --help` |

### Dependencies

See `skills/wechat/SKILL.md` for the pip install command: `pip install pyautogui pyperclip pyperclipimg`.
