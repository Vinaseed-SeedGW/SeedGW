#!/usr/bin/env bash
# Đồng bộ hai chiều SEEDGW\Test và SEEDGW\Production với GitHub, để làm việc từ nhiều máy.
# Không bao giờ đẩy đè (--force), không tự trộn khi máy này và GitHub cùng có commit khác nhau.
#
#   git-dong-bo.sh pull  : lấy bản mới từ GitHub, nhập thẳng (fast-forward) nếu được. Hook SessionStart.
#   git-dong-bo.sh push  : đẩy commit chưa lên GitHub của nhánh đang mở.                Hook Stop.
#   git-dong-bo.sh sync  : pull rồi push.                                                 Lịch 30 phút một lần.
#   --hook=SessionStart | --hook=Stop : in kết quả dạng JSON cho hook Claude Code.
#
# Thoát mã 1 khi có việc cần người xử lý (lệch nhánh, lỗi mạng), để lịch đồng bộ hiện thông báo.

set -u
mode="${1:-sync}"
hook=""
for a in "$@"; do case "$a" in --hook=*) hook="${a#--hook=}" ;; esac; done

script_dir="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$script_dir" rev-parse --show-toplevel 2>/dev/null)" || { echo "Không thấy kho git"; exit 1; }

# Các thư mục cần đồng bộ: mọi worktree nằm cạnh kho chính trong SEEDGW (Test, Production).
# Bỏ qua worktree tạm ở nơi khác (thư mục scratchpad của Claude).
dirs=()
main_wt=""
while IFS= read -r p; do
  q="$(cd "$p" 2>/dev/null && pwd)" || continue
  if [ -z "$main_wt" ]; then main_wt="$q"; fi
  if [ "$(dirname "$q")" = "$(dirname "$main_wt")" ]; then dirs+=("$q"); fi
done < <(git -C "$repo" worktree list --porcelain | sed -n 's/^worktree //p')

msgs=()
bad=0
say() { msgs+=("$1"); }
warn() { msgs+=("$1"); bad=1; }

counts() { # in "ahead behind" của HEAD so với nhánh trên GitHub
  git -C "$1" rev-list --left-right --count "HEAD...@{u}" 2>/dev/null
}

fetch_all() {
  local out
  if ! out="$(git -C "$main_wt" fetch --prune --quiet origin 2>&1)"; then
    warn "Không kết nối được GitHub: ${out%%$'\n'*}"
    return 1
  fi
}

pull_dir() {
  local d="$1" n b ahead behind out
  n="$(basename "$d")"
  b="$(git -C "$d" symbolic-ref --quiet --short HEAD)" || { say "$n: đang ở commit lẻ, bỏ qua"; return; }
  git -C "$d" rev-parse --quiet --verify '@{u}' >/dev/null 2>&1 || return 0
  read -r ahead behind < <(counts "$d")
  [ "${behind:-0}" -eq 0 ] && return
  if [ "${ahead:-0}" -gt 0 ]; then
    warn "$n ($b): máy này có $ahead commit, GitHub có $behind commit khác, chưa trộn, cần xử lý tay"
    return
  fi
  # git tự từ chối nếu việc kéo về đè lên tệp đang sửa dở, nên không mất gì.
  if out="$(git -C "$d" merge --ff-only --quiet '@{u}' 2>&1)"; then
    say "$n ($b): đã kéo $behind commit mới từ GitHub"
  else
    warn "$n ($b): kéo về không được, có thể do tệp đang sửa dở hoặc đang mở: ${out%%$'\n'*}"
  fi
}

# Nhánh main/production không mở ở thư mục nào thì cập nhật thẳng nhánh, chỉ khi nhập thẳng được.
pull_idle_branches() {
  local br before after
  for br in main production; do
    git -C "$main_wt" show-ref --quiet --verify "refs/heads/$br" || continue
    git -C "$main_wt" worktree list --porcelain | grep -qx "branch refs/heads/$br" && continue
    before="$(git -C "$main_wt" rev-parse "refs/heads/$br")"
    git -C "$main_wt" fetch --quiet origin "$br:$br" 2>/dev/null || continue
    after="$(git -C "$main_wt" rev-parse "refs/heads/$br")"
    [ "$before" != "$after" ] && say "nhánh $br: đã cập nhật theo GitHub"
  done
}

push_dir() {
  local d="$1" n b ahead behind out fresh
  n="$(basename "$d")"
  b="$(git -C "$d" symbolic-ref --quiet --short HEAD)" || return 0
  if git -C "$d" rev-parse --quiet --verify '@{u}' >/dev/null 2>&1; then
    read -r ahead behind < <(counts "$d")
    [ "${ahead:-0}" -eq 0 ] && return
    if [ "${behind:-0}" -gt 0 ]; then
      warn "$n ($b): GitHub có $behind commit chưa kéo về, chưa đẩy $ahead commit của máy này, cần trộn trước"
      return
    fi
    if out="$(git -C "$d" push --quiet origin "$b" 2>&1)"; then
      say "$n ($b): đã đẩy $ahead commit lên GitHub"
    else
      warn "$n ($b): đẩy lên GitHub lỗi: ${out%%$'\n'*}"
    fi
  else
    # Nhánh việc mới, chưa có trên GitHub: đẩy khi đã có commit riêng (commit chưa nằm ở nhánh nào trên GitHub).
    fresh="$(git -C "$d" rev-list --count HEAD --not --remotes=origin 2>/dev/null || echo 0)"
    [ "$fresh" -eq 0 ] && return
    if out="$(git -C "$d" push --quiet -u origin "$b" 2>&1)"; then
      say "$n ($b): đã đưa nhánh lên GitHub ($fresh commit)"
    else
      warn "$n ($b): đẩy nhánh mới lên GitHub lỗi: ${out%%$'\n'*}"
    fi
  fi
}

case "$mode" in
  pull) if fetch_all; then for d in "${dirs[@]}"; do pull_dir "$d"; done; pull_idle_branches; fi ;;
  push) for d in "${dirs[@]}"; do push_dir "$d"; done ;;
  sync)
    if fetch_all; then
      for d in "${dirs[@]}"; do pull_dir "$d"; done
      pull_idle_branches
      for d in "${dirs[@]}"; do push_dir "$d"; done
    fi ;;
  *) echo "Cách dùng: git-dong-bo.sh pull|push|sync [--hook=SessionStart|Stop]"; exit 2 ;;
esac

[ "${#msgs[@]}" -eq 0 ] && exit "$bad"

text="Đồng bộ GitHub: $(printf '%s; ' "${msgs[@]}")"
text="${text%; }"

if [ -z "$hook" ]; then
  printf '%s\n' "${msgs[@]}"
  exit "$bad"
fi

esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | tr -d '\r\n\t'; }
t="$(esc "$text")"
if [ "$hook" = "SessionStart" ]; then
  printf '{"systemMessage":"%s","hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$t" "$t"
else
  printf '{"systemMessage":"%s"}\n' "$t"
fi
exit 0
