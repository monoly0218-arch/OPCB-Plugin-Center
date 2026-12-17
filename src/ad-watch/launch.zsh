set -eu
umask 077
[[ "$OSTYPE" == darwin* ]] || exit 13
unset ELECTRON_RUN_AS_NODE NODE_OPTIONS NODE_PATH
work=$(/usr/bin/mktemp -d "${TMPDIR:-/tmp}/opcb-watch.XXXXXXXX")
trap '/bin/rm -rf -- "$work"' EXIT
trap 'exit 143' TERM HUP INT
valid() {
  [[ -f "$1" ]] && [[ "$(/usr/bin/shasum -a 256 "$1" | /usr/bin/cut -d' ' -f1)" == "$2" ]]
}
IFS= read -r payload
print -rn -- "$payload" | /usr/bin/base64 -D > "$work/helper.zip" || exit 14
valid "$work/helper.zip" "__HELPER_SHA__" || exit 14
/usr/bin/ditto -x -k "$work/helper.zip" "$work/helper"
IFS= read -r viewer
IFS= read -r account
print -rl -- "$viewer" "$account" > "$work/identity"
. "$work/helper/runtime.zsh"
