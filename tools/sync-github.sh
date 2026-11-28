#!/usr/bin/env bash
# 把完整版同步到 GitHub 公开仓库 IKT-DEF/IKT_RLStudy（原名 ikt.github.io）。
# 用法：tools/sync-github.sh "提交说明"
# 需要：仓库已克隆到 /home/claude/ikt_rlstudy，并且本会话有推送权限。
set -euo pipefail
REPO=/home/claude/ikt_rlstudy
MSG=${1:-"同步最新版"}
[ -d "$REPO/.git" ] || { echo "没有找到 $REPO，先克隆：git clone --depth 1 https://github.com/IKT-DEF/IKT_RLStudy $REPO" >&2; exit 1; }
git -C "$REPO" pull --ff-only -q origin main      # 先拿到远端最新，避免覆盖别人的提交
"$(dirname "$0")/export-public.sh" "$REPO"        # 按公开版规则整体替换（保留 .git）
cd "$REPO"
git add -A
if git diff --cached --quiet; then echo "没有变化，不需要推送"; exit 0; fi
git diff --cached --stat | tail -1
git -c user.name="IKT-DEF" -c user.email="qwertyuiop1515497318@gmail.com" commit -qm "$MSG

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git -c push.negotiate=true push -q origin main
echo "已推送：$(git rev-parse --short HEAD)"
