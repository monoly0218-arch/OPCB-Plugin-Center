"""Build the single JS entry and its pinned, read-only companion."""
import base64, hashlib, io, json, zipfile
from pathlib import Path

here = Path(__file__).resolve().parent
dist = here.parents[1] / 'plugins/opcb.ad-watch/0.1.0-rc.2'
payload = io.BytesIO()
with zipfile.ZipFile(payload, 'w') as archive:
    for name in ['package.json', 'runtime.zsh'] + ['src/' + f for f in (
        'bark.js destination.js index.html main.js messages.js monitor.js opcb.png '
        'phone-ui.js phones.js preload.js reader.js report-source.js rules.js ui.js verification.js').split()]:
        info = zipfile.ZipInfo(name)
        info.external_attr = 0o100600 << 16
        archive.writestr(info, (here / 'helper' / name).read_bytes(), zipfile.ZIP_DEFLATED, 9)
raw = payload.getvalue()
launch = (here/'launch.zsh').read_text().replace('__HELPER_SHA__', hashlib.sha256(raw).hexdigest())
manifest = dict(id='opcb.ad-watch', name='投放监控', apiVersion=1,
    description='在 Mac 上查看千川消耗与计划红线。首次启动下载并校验约 110 MB 运行库，在本机登录，只提醒。',
    host=dict(processes=[dict(id='watch', program='env', args=['/bin/zsh', '-f', '-c', launch])],
        networkOrigins=['https://qianchuan.jinritemai.com','https://fxg.jinritemai.com',
          'https://api.day.app','https://work.paolab.cn','https://github.com','https://npmmirror.com']))
(dist/'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')
code = (here/'page.js').read_text().replace('__ARCHIVE__', base64.b64encode(raw).decode())
(dist/'plugin.js').write_text(code)
