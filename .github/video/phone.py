"""Plays a game on a simulator through WebDriverAgent and films it."""
import json, os, signal, subprocess, sys, time, urllib.request

UDID, BASE = os.environ['UDID'], 'http://127.0.0.1:8100'
OUT = os.environ.get('OUT', 'video')


def call(method, path, body=None, timeout=120):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(BASE + path, data, {'Content-Type': 'application/json'}, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)['value']


def simctl(*args, **kw):
    return subprocess.run(['xcrun', 'simctl', *args], **kw)


class Phone:
    def __init__(self, app):
        self.app, self.film = app, None
        for _ in range(90):
            try:
                call('GET', '/status', timeout=5); break
            except OSError:
                time.sleep(2)
        # The games never stop moving, so waiting for a still screen would hang every step.
        caps = {'shouldWaitForQuiescence': False, 'waitForIdleTimeout': 0}
        self.at = '/session/' + call('POST', '/session', {'capabilities': {'alwaysMatch': caps}})['sessionId']
        call('POST', self.at + '/appium/settings', {'settings': {'waitForIdleTimeout': 0, 'animationCoolOffTimeout': 0}})
        size = call('GET', self.at + '/window/size')
        self.w, self.h = size['width'], size['height']
        print('screen', self.w, self.h, flush=True)

    def launch(self):
        simctl('launch', UDID, self.app, check=True)

    def find(self, text):
        rule = f'label MATCHES "{text}" AND visible == 1'
        found = call('POST', self.at + '/elements', {'using': 'predicate string', 'value': rule})
        return list(found[-1].values())[0] if found else None

    def wait(self, text, sec=60):
        end = time.time() + sec
        while time.time() < end:
            e = self.find(text)
            if e:
                return e
        self.shot('missing')
        sys.exit(f'never saw: {text}')

    def press(self, text, sec=60):
        r = call('GET', f'{self.at}/element/{self.wait(text, sec)}/rect')
        self.tap(r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)

    def tap(self, x, y):
        self.move([(0, x, y), (0.06, x, y)])

    def move(self, points):
        """One finger, points as (seconds, x, y): down at the first, up after the last."""
        t, x, y = points[0]
        steps = [{'type': 'pointerMove', 'duration': 0, 'x': round(x), 'y': round(y)}, {'type': 'pointerDown', 'button': 0}]
        for u, x, y in points[1:]:
            steps.append({'type': 'pointerMove', 'duration': round((u - t) * 1000), 'x': round(x), 'y': round(y)}); t = u
        steps.append({'type': 'pointerUp', 'button': 0})
        call('POST', self.at + '/actions', {'actions': [{'type': 'pointer', 'id': 'finger', 'parameters': {'pointerType': 'touch'}, 'actions': steps}]})

    def shot(self, name):
        simctl('io', UDID, 'screenshot', f'{OUT}/{name}.png')

    def record(self):
        self.film = subprocess.Popen(['xcrun', 'simctl', 'io', UDID, 'recordVideo', '--codec=h264', '--force', f'{OUT}/raw.mp4'], stderr=subprocess.PIPE, text=True)
        for line in self.film.stderr:
            if 'Recording started' in line:
                break
        self.began = time.time()

    def mark(self, what):
        print(f'{time.time() - self.began:6.2f} {what}', flush=True)

    def stop(self):
        self.mark('stop')
        self.film.send_signal(signal.SIGINT)
        self.film.wait(60)
