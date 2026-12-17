"""Run only handshake and stop from native pack. No start/read command."""
import json, os, re, selectors, shutil, signal, subprocess, sys, tempfile
from pathlib import Path
packed = json.loads(Path(sys.argv[1]).read_text())
assert packed['manifest']['id'] == 'opcb.ad-watch'
proc = packed['manifest']['host']['processes'][0]
payload = re.search(r'const payload = "([a-zA-Z0-9+/=]+)"', packed['code'])[1]
with tempfile.TemporaryDirectory() as t:
    home = Path(t)
    cache = home/'Library/Caches/opcb.ad-watch'
    cache.mkdir(parents=True)
    runtime = Path(sys.argv[2])
    shutil.copyfile(runtime, cache/runtime.name)
    for bad in (True, False):
        child = subprocess.Popen([proc['program'],*proc['args']], env={**os.environ, 'HOME': t, 'TMPDIR':t, 'CFFIXED_USER_HOME':t},
            text=True, start_new_session=True, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        try:
            child.stdin.write(('YQ==' if bad else payload)+'\n'+'a'*64+'\n'+'12345678\n')
            child.stdin.flush()
            if bad:
                assert child.wait(timeout=10)==14
                print('Altered archive rejected',flush=True)
                continue
            events = selectors.DefaultSelector()
            events.register(child.stdout,selectors.EVENT_READ)
            while True:
                assert events.select(timeout=35),'No startup signal'
                line = child.stdout.readline()
                assert line, child.wait(timeout=3)
                if line.startswith('ADWATCH '):
                    print(line.strip(),flush=True)
                    if json.loads(line[8:])['type']=='ready':
                        child.stdin.write('stop\n')
                        child.stdin.flush()
                        break
            assert child.wait(timeout=10)==0
            assert not list(home.glob('opcb-watch.*'))
            print('Ready, stopped, temporary files removed', flush=True)
        finally:
            if child.poll() is None: os.killpg(child.pid,signal.SIGTERM)
