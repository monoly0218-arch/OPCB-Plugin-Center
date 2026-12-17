arch=x64
sha=1c1610dd4f2176690ad8b89a4db62f1beef155c05db372bd5c5c4493f5bc3091
if [[ "$(/usr/sbin/sysctl -n hw.optional.arm64 2>/dev/null || true)" == 1 ]]; then
  arch=arm64
  sha=6ccded869a1211225ae94258a0988429fe02aedbdafd979e09fb91c9445a01b3
fi
name="electron-v45.7.0-darwin-$arch.zip"
cache="$HOME/Library/Caches/opcb.ad-watch"
/bin/mkdir -p "$cache"
if ! valid "$cache/$name" "$sha"; then
  print 'ADWATCH {"type":"download"}'
  for url in "https://github.com/electron/electron/releases/download/v45.7.0" "https://npmmirror.com/mirrors/electron/45.7.0"; do
    if /usr/bin/curl -q -fsSL --proto '=https' --proto-redir '=https' --connect-timeout 12 --max-time 240 -o "$work/runtime.zip" "$url/$name" && valid "$work/runtime.zip" "$sha"; then
      /bin/mv -f "$work/runtime.zip" "$cache/$name"
      break
    fi
  done
fi
print 'ADWATCH {"type":"extract"}'
/bin/cp "$cache/$name" "$work/verified.zip" || exit 15
valid "$work/verified.zip" "$sha" || exit 15
/usr/bin/ditto -x -k "$work/verified.zip" "$work/runtime" || exit 16
"$work/runtime/Electron.app/Contents/MacOS/Electron" "$work/helper"
