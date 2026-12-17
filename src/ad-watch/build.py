"""Build the single JS entry and its pinned, read-only companion."""
import argparse, re, shutil, base64, hashlib, io, json, zipfile
from pathlib import Path

here = Path(__file__).resolve().parent
dist = here.parents[1] / 'plugins/opcb.ad-watch/0.1.0-rc.3'
parser = argparse.ArgumentParser()
parser.add_argument('--internal', type=Path, help='Output outside the repository, paired with a local default store file')
parser.add_argument('--defaults', type=Path)
args = parser.parse_args()
defaults = []
if args.internal or args.defaults:
    if not args.internal or not args.defaults:
        parser.error('Provide both --internal and --defaults')
    for path in (args.internal, args.defaults):
        if here.parents[1] in path.resolve().parents or path.resolve() == here.parents[1]:
            parser.error('Private settings and builds must stay outside the checkout')
    row = json.loads(args.defaults.read_text())
    if not (isinstance(row["name"], str) and 0 < len(row["name"].strip()) <= 32 and
            re.fullmatch(r"https://qianchuan[.]jinritemai[.]com/home[?]aavid=[0-9]{6,24}", row["link"])):
        parser.error('Invalid store name or homepage URL')
    defaults = [dict(name=row["name"].strip(), link=row["link"])]
    args.internal.mkdir(mode=0o700, parents=True, exist_ok=True)
    for name in ('README.md', 'catalog.json', 'icon.png'):
        shutil.copyfile(dist / name, args.internal / name)
    dist = args.internal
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
code = code.replace('/* DEFAULT_STORES */[]', json.dumps(defaults, ensure_ascii=False))
(dist/'plugin.js').write_text(code)
