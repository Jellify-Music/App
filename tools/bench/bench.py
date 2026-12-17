#!/usr/bin/env python3
"""Re-Jellify vs upstream Jellify benchmark. See README.md.

    bench.py android --device 127.0.0.1:15021 [--runs 5] [--only cold,library]
    bench.py ios --device <UDID> [--runs 5]

Both apps must be installed and signed in on the device (user demo, local fixture).
"""

import argparse
import json
import os
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from video import analyze, decode  # noqa: E402

APPS = {
    "upstream": {"id": "com.cosmonautical.jellify"},
    "port": {"id": "com.cosmonautical.jellify.nitro"},
}
TARGET = 0.5
PERF_EMULATOR = "127.0.0.1:15041"
RDIR = "/data/local/tmp/issue-749"

SEARCH_TERM = "blue"
FLING_SWIPES = 12
SETTLE = 4

# Layout on a 1080x2400 screen (Pixel 8 emulator), scaled to the device size at run time.
REF = (1080, 2400)
TAB_BAR_Y = 2270
TABS = {"home": 107, "library": 324, "search": 540, "discover": 755, "settings": 971}
LIB_TAB_Y = 195
LIB_TABS = {"artists": 135, "albums": 405, "tracks": 675, "playlists": 945}
FIRST_ITEM = {"artists": (540, 563), "albums": (300, 563), "tracks": (540, 563), "playlists": (540, 463)}
SEARCH_INPUT = (540, 325)

HOME_REGION = (0.10, 0.35)
LIST_REGION = (0.18, 0.45)
SCREEN_REGION = (0.10, 0.90)
SEARCH_REGION = (0.18, 0.60)

OPENS = ["album", "artist", "playlist"]
OPEN_TAB = {"album": "albums", "artist": "artists", "playlist": "playlists"}

METRICS = [
    ("cold_displayed", "Cold start to process displayed", "ms"),
    ("cold_content", "Cold start to first Home content", "ms"),
    ("rt_cpu", "Cold start: RenderThread CPU time (20 s)", "ms"),
    ("drawframe", "Cold start: DrawFrame sum (20 s)", "ms"),
    ("drawframe_first", "Cold start: DrawFrame sum to first-content settle (last frame > 150 ms)", "ms"),
    ("drawlayer", "Cold start: drawLayer events (20 s)", "n"),
    ("postandwait", "Cold start: main thread blocked in postAndWait (20 s)", "ms"),
    ("warm_start", "Warm start", "ms"),
    ("lib_artists", "Library Artists: first item", "ms"),
    ("lib_albums", "Library Albums: first item", "ms"),
    ("lib_tracks", "Library Tracks: first item", "ms"),
    ("lib_playlists", "Library Playlists: first item", "ms"),
    ("open_album", "Open Album to content", "ms"),
    ("open_artist", "Open Artist to content", "ms"),
    ("open_playlist", "Open Playlist to content", "ms"),
    ("search", "Search results after typing", "ms"),
    ("tab_settings", "First open of Settings tab", "ms"),
    ("tab_search", "First open of Search tab", "ms"),
    ("tab_discover", "First open of Discover tab", "ms"),
    ("home_return", "Return to Home tab", "ms"),
    ("play", "Play track to audio start", "ms"),
    ("jank_p95", "Scroll fling Tracks: p95 frame time", "ms"),
    ("jank_slow_pct", "Scroll fling Tracks: slow frames", "%"),
    ("memory", "Memory after browse (PSS or footprint)", "MB"),
]


def log(*a):
    print(*a, file=sys.stderr, flush=True)


class Device:
    """Backend contract: each method returns milliseconds (or None when the step failed)."""

    def pt(self, x, y):
        sx, sy = self.size
        return round(x * sx / REF[0]), round(y * sy / REF[1])


class Android(Device):
    platform = "android"
    SIZE = "540x1200"

    def __init__(self, serial):
        self.serial = serial
        self.env = dict(os.environ, ANDROID_ADB_SERVER_PORT=os.environ.get("ANDROID_ADB_SERVER_PORT", "5038"))
        self.activity = {}
        self.tmp = tempfile.mkdtemp(prefix="bench-video-")
        self.size = (1080, 2400)
        self.video_dir = None
        self.label = ""
        self.keep_data = False

    def adb(self, *args, timeout=300):
        r = subprocess.run(["adb", "-s", self.serial, *args], capture_output=True, env=self.env, timeout=timeout)
        return r.stdout.decode("utf-8", "replace")

    def sh(self, script, timeout=300):
        return self.adb("shell", script, timeout=timeout)

    def check_ready(self, apps):
        for name in apps:
            app = APPS[name]
            if f"package:{app['id']}" not in self.sh(f"pm list packages {app['id']}"):
                sys.exit(f"{name} ({app['id']}) is not installed on {self.serial}")
            if ":" in self.serial or name == "port":
                self.sh(f"pm grant {app['id']} android.permission.POST_NOTIFICATIONS")
        self.physical = ":" not in self.serial
        self.sh(f"mkdir -p {RDIR}")
        self.fixture_host = "10.0.2.2"
        if self.physical:
            self.fixture_host = "127.0.0.1"
            subprocess.run(["adb", "-s", self.serial, "reverse", "tcp:8096", "tcp:8096"], env=self.env, capture_output=True)
        self.has_su = "uid=0" in self.sh("su 0 id 2>&1")
        m = re.search(r"Physical size: (\d+)x(\d+)", self.sh("wm size"))
        if m:
            self.size = (int(m.group(1)), int(m.group(2)))
        if self.physical:
            vol = re.search(r"volume is (\d+)", self.sh("cmd media_session volume --stream 3 --get 2>&1"))
            self.silent = bool(vol) and int(vol.group(1)) == 0
        else:
            self.sh("cmd media_session volume --stream 3 --set 0")
            self.silent = True

    def act(self, app):
        pkg = APPS[app]["id"]
        if pkg not in self.activity:
            out = self.sh(f"cmd package resolve-activity --brief {pkg}").strip().splitlines()
            self.activity[pkg] = out[-1].strip()
        return self.activity[pkg]

    def dump(self):
        return self.sh(f"rm -f {RDIR}/bench.xml; uiautomator dump {RDIR}/bench.xml >/dev/null 2>&1; cat {RDIR}/bench.xml")

    def tap_id(self, rid, tries=40):
        rx = re.compile(r"<node [^>]*resource-id=\"" + re.escape(rid) + r"\"[^>]*>")
        for _ in range(tries):
            xml = self.dump()
            m = rx.search(xml)
            if m:
                b = list(map(int, re.findall(r"\d+", re.search(r'bounds="([^"]*)"', m.group(0)).group(1))))
                self.sh(f"input tap {(b[0] + b[2]) // 2} {(b[1] + b[3]) // 2}")
                return
            if "android:id/autofill_save" in xml:
                self.sh("input keyevent KEYCODE_BACK")
            time.sleep(2)
        raise RuntimeError(f"not on screen: {rid}")

    def tap_text(self, needle, scroll=6):
        rx = re.compile(r"<node [^>]*(?:text|content-desc)=\"[^\"]*" + re.escape(needle) + r"[^\"]*\"[^>]*>")
        for _ in range(scroll):
            m = rx.search(self.dump())
            if m:
                b = list(map(int, re.findall(r"\d+", re.search(r'bounds="([^"]*)"', m.group(0)).group(1))))
                self.sh(f"input tap {(b[0] + b[2]) // 2} {(b[1] + b[3]) // 2}")
                return
            w, h = self.size
            self.sh(f"input swipe {w // 2} {h * 3 // 4} {w // 2} {h // 4} 300")
            time.sleep(1)
        raise RuntimeError(f"text not on screen: {needle}")

    def library_loads(self):
        if 'resource-id="server_address_input"' in self.dump():
            return False
        self.tap_id("library-tab-button")
        for _ in range(12):
            if re.search(r'resource-id="[a-z]+-item-0"', self.dump()):
                return True
            time.sleep(2)
        return False

    def sign_in_ui(self):
        self.tap_id("server_address_input")
        time.sleep(1)
        for part in ("http://", self.fixture_host, ":8096"):
            self.sh(f"input text {part}")
            time.sleep(1)
        self.sh("input keyevent KEYCODE_BACK")
        time.sleep(1)
        self.tap_id("connect_button")
        self.tap_id("username_input")
        self.sh("input text demo")
        self.sh("input keyevent KEYCODE_BACK")
        time.sleep(1)
        self.tap_id("sign_in_button")

    def resume_user_install(self, app):
        """The upstream app on a physical device is the user's own install: never cleared, signed out and in through the UI."""
        self.sh(f"am force-stop {APPS[app]['id']}; am start -n {self.act(app)}")
        time.sleep(15)
        if not (self.library_loads() or self.library_loads()):
            if 'resource-id="server_address_input"' not in self.dump():
                self.tap_id("settings-tab-button")
                time.sleep(3)
                self.tap_text("Sign Out")
                time.sleep(2)
                for _ in range(2):
                    if 'resource-id="server_address_input"' in self.dump():
                        break
                    try:
                        self.tap_text("Sign Out", scroll=1)
                    except RuntimeError:
                        self.tap_text("Yes", scroll=1)
                    time.sleep(2)
            self.sign_in_ui()
            for _ in range(60):
                if 'resource-id="recently-played-0"' in self.dump():
                    break
                time.sleep(2)
        time.sleep(5)

    def resume_port(self):
        """--keep-data: reuses the port's signed-in install and warms every Library tab; False when it is not signed in."""
        self.sh(f"am force-stop {APPS['port']['id']}; am start -n {self.act('port')}")
        time.sleep(12)
        if 'resource-id="library-tab-button"' not in self.dump():
            return False
        self.tap_id("library-tab-button")
        time.sleep(2)
        for tab in LIB_TABS:
            self.tap(LIB_TABS[tab], LIB_TAB_Y, 3)
        time.sleep(5)
        return True

    def ensure_session(self, app):
        if self.physical:
            subprocess.run(["adb", "-s", self.serial, "reverse", "tcp:8096", "tcp:8096"], env=self.env, capture_output=True)
        if self.physical and app == "upstream":
            return self.resume_user_install(app)
        if self.keep_data and app == "port" and self.resume_port():
            return
        """Fresh sign-in as demo: both apps share one Jellyfin device id, so signing in one revokes the other."""
        pkg = APPS[app]["id"]
        self.sh(f"pm clear {pkg}; pm grant {pkg} android.permission.POST_NOTIFICATIONS; am start -n {self.act(app)}")
        self.sign_in_ui()
        for _ in range(60):
            if 'resource-id="recently-played-0"' in self.dump():
                break
            time.sleep(2)
        else:
            raise RuntimeError("sign-in did not reach Home")
        time.sleep(10)

    def stop(self, app):
        self.sh(f"am force-stop {APPS[app]['id']}; input keyevent KEYCODE_HOME")
        time.sleep(2)

    def record(self, action, seconds, region, step="step"):
        """Runs `action` (shell) two seconds into a screen recording; returns (ms to settled, action stdout)."""
        remote = f"{RDIR}/bench.mp4"
        out = self.sh(
            f"rm -f {remote}; echo TR $(date +%s%N); screenrecord --size {self.SIZE} --bit-rate 6000000 "
            f"--time-limit {seconds} {remote} >/dev/null 2>&1 & sleep 2; echo TA $(date +%s%N); {action}; wait",
            timeout=seconds + 120,
        )
        local = os.path.join(self.tmp, "step.mp4")
        with open(local, "wb") as f:
            f.write(subprocess.run(["adb", "-s", self.serial, "exec-out", "cat", remote],
                                   capture_output=True, env=self.env).stdout)
        if self.video_dir:
            os.makedirs(self.video_dir, exist_ok=True)
            shutil.copy(local, os.path.join(self.video_dir, f"{self.label}-{step}.mp4"))
        tr, ta = re.search(r"TR (\d+)", out), re.search(r"TA (\d+)", out)
        offset = (int(ta.group(1)) - int(tr.group(1))) / 1e9 if tr and ta else 2.1
        ms, note = analyze(decode(local), region, offset)
        if ms is None:
            log(f"    no result: {note}")
        return ms, out

    def tap_cmd(self, x, y):
        x, y = self.pt(x, y)
        return f"input tap {x} {y}"

    def tap(self, x, y, settle=1.5):
        self.sh(self.tap_cmd(x, y))
        time.sleep(settle)

    def launch_cold(self, app):
        self.stop(app)
        ms, out = self.record(f"am start -W -n {self.act(app)}", 45, HOME_REGION, "cold")
        tt = re.search(r"TotalTime: (\d+)", out)
        return {"cold_displayed": int(tt.group(1)) if tt else None, "cold_content": ms}

    def trace_cold(self, app):
        if not self.has_su:
            return {}
        pkg = APPS[app]["id"]
        remote = f"{RDIR}/atrace.txt"
        self.stop(app)
        self.sh(
            f"rm -f {remote}; su 0 sh -c 'atrace -t 20 -b 131072 gfx view wm am dalvik res ss -a {pkg} -o {remote}' "
            ">/dev/null 2>&1 &"
        )
        time.sleep(2)
        self.sh(f"am start -W -n {self.act(app)}")
        time.sleep(21)
        pid = self.sh(f"pidof {pkg}").split()[0]
        stats = self.sh(
            f'for t in /proc/{pid}/task/*; do echo "$(cat $t/comm)|$(cat $t/stat)"; done'
        )
        rt = 0
        for line in stats.splitlines():
            if line.startswith("RenderThread|") and ")" in line:
                f = line.rsplit(")", 1)[1].split()
                rt += int(f[11]) + int(f[12])
        local = os.path.join(self.tmp, "trace.txt")
        with open(local, "wb") as f:
            f.write(subprocess.run(["adb", "-s", self.serial, "exec-out", "su", "0", "cat", remote],
                                   capture_output=True, env=self.env).stdout)
        self.sh(f"rm -f {remote}")
        if self.video_dir:
            os.makedirs(self.video_dir, exist_ok=True)
            subprocess.run(["gzip", "-c", local], stdout=open(os.path.join(self.video_dir, f"{self.label}-trace.txt.gz"), "wb"))
        res = parse_trace(local, pkg, pid)
        res["rt_cpu"] = rt * 10.0
        return res

    def warm_start(self, app):
        self.sh("input keyevent KEYCODE_HOME")
        time.sleep(3)
        return self.record(f"am start -W -n {self.act(app)}", 8, SCREEN_REGION, "warm")[0]

    def start_ready(self, app):
        self.stop(app)
        self.sh(f"am start -W -n {self.act(app)}")
        time.sleep(7)

    def goto_tab(self, tab):
        self.tap(TABS[tab], TAB_BAR_Y, SETTLE)

    def lib_first_item(self, tab, via_bottom_tab):
        if via_bottom_tab:
            x, y = TABS["library"], TAB_BAR_Y
        else:
            x, y = LIB_TABS[tab], LIB_TAB_Y
        return self.record(self.tap_cmd(x, y), 9, LIST_REGION, f"lib-{tab}")[0]

    def open_item(self, kind):
        tab = OPEN_TAB[kind]
        self.goto_tab("library")
        self.tap(LIB_TABS[tab], LIB_TAB_Y, SETTLE)
        ms, _ = self.record(self.tap_cmd(*FIRST_ITEM[tab]), 9, SCREEN_REGION, f"open-{kind}")
        self.sh("input keyevent KEYCODE_BACK")
        time.sleep(2)
        return ms

    def tab_first_open(self, tab):
        return self.record(self.tap_cmd(TABS[tab], TAB_BAR_Y), 9, SCREEN_REGION, f"tab-{tab}")[0]

    def search(self):
        self.goto_tab("search")
        self.tap(*SEARCH_INPUT, 2)
        return self.record(f"input text {SEARCH_TERM}", 9, SEARCH_REGION, "search")[0]

    def play(self):
        if not self.silent:
            return None
        self.goto_tab("library")
        self.tap(LIB_TABS["tracks"], LIB_TAB_Y, SETTLE)
        for _ in range(8):
            xml = self.sh(f"rm -f {RDIR}/bench.xml; uiautomator dump {RDIR}/bench.xml >/dev/null 2>&1; cat {RDIR}/bench.xml")
            if 'resource-id="track-item-0"' in xml:
                break
            time.sleep(4)
        x, y = self.pt(*FIRST_ITEM["tracks"])
        started = r"u/pid:[0-9]+/[0-9]+ state:started attr:AudioAttributes: usage=USAGE_MEDIA"
        out = self.sh(
            f"input tap {x} {y}; t0=$(date +%s%N); echo T0 $t0; n=0; "
            f"while [ $n -lt 300 ]; do if dumpsys audio | grep -qE '{started}'; then echo E $(date +%s%N); break; fi; n=$((n+1)); done"
        )
        t0 = re.search(r"T0 (\d+)", out)
        e = re.search(r"E (\d+)", out)
        self.sh("input keyevent KEYCODE_MEDIA_PAUSE")
        return (int(e.group(1)) - int(t0.group(1))) / 1e6 if t0 and e else None

    def fling_jank(self, app):
        pkg = APPS[app]["id"]
        self.sh(f"dumpsys gfxinfo {pkg} reset >/dev/null")
        x, y1 = self.pt(540, 1900)
        _, y2 = self.pt(540, 500)
        self.sh(
            f"i=0; while [ $i -lt {FLING_SWIPES} ]; do input swipe {x} {y1} {x} {y2} 90; sleep 0.25; i=$((i+1)); done"
        )
        time.sleep(1)
        out = self.sh(f"dumpsys gfxinfo {pkg}")

        def num(rx):
            m = re.search(rx, out)
            return float(m.group(1)) if m else None

        total, slow = num(r"Total frames rendered: (\d+)"), num(r"Janky frames: (\d+)")
        return {
            "jank_p95": num(r"95th percentile: (\d+)ms"),
            "jank_slow_pct": 100.0 * slow / total if total and slow is not None else None,
        }

    def memory(self, app):
        out = self.sh(f"dumpsys meminfo {APPS[app]['id']}")
        m = re.search(r"TOTAL PSS:\s+(\d+)", out) or re.search(r"^\s*TOTAL\s+(\d+)", out, re.M)
        return int(m.group(1)) / 1024 if m else None

    def cleanup(self):
        self.sh(f"input keyevent KEYCODE_MEDIA_PAUSE; input keyevent KEYCODE_HOME; rm -rf {RDIR}")
        if self.physical:
            subprocess.run(["adb", "-s", self.serial, "reverse", "--remove", "tcp:8096"], env=self.env, capture_output=True)


TRACE_LINE = re.compile(r"^\s*(.+?)-(\d+)\s+\(\s*([\d-]+)\)\s+\[(\d+)\]\s+\S+\s+([\d.]+):\s+(\w+):\s*(.*)$")


def parse_trace(path, pkg, pid):
    t0 = None
    stacks = {}
    draw = pam = 0.0
    layers = 0
    frames = []
    for line in open(path, errors="ignore"):
        m = TRACE_LINE.match(line)
        if not m:
            continue
        _, tid, tgid, _, ts, event, rest = m.groups()
        if event != "tracing_mark_write":
            continue
        ts = float(ts)
        if t0 is None:
            if rest.startswith("S|") and f"launching: {pkg}" in rest:
                t0 = ts
            continue
        if tgid != pid:
            continue
        stack = stacks.setdefault(tid, [])
        if rest.startswith("B|"):
            stack.append((ts, rest.split("|", 2)[2] if rest.count("|") >= 2 else ""))
        elif rest.startswith("E") and stack:
            begin, name = stack.pop()
            if name.startswith("DrawFrame"):
                draw += ts - begin
                frames.append((ts, ts - begin))
            elif name.startswith("postAndWait") and tid == pid:
                pam += ts - begin
            if "drawlayer" in name.lower():
                layers += 1
    big = [i for i, (_, d) in enumerate(frames) if d > 0.15]
    first = sum(d for _, d in frames[: big[-1] + 1]) if big else draw
    return {
        "drawframe": draw * 1000,
        "drawframe_first": first * 1000,
        "postandwait": pam * 1000,
        "drawlayer": float(layers),
    }


def quartiles(xs):
    xs = sorted(x for x in xs if x is not None)
    if not xs:
        return None, None, None
    if len(xs) < 4:
        return xs[0], statistics.median(xs), xs[-1]
    q = statistics.quantiles(xs, n=4, method="inclusive")
    return q[0], q[1], q[2]


def median(xs):
    xs = [x for x in xs if x is not None]
    return statistics.median(xs) if xs else None


def run_app(dev, app, scenarios):
    res = {}
    if hasattr(dev, "ensure_session"):
        dev.ensure_session(app)

    def put(k, v):
        if v is not None:
            res[k] = v

    if "cold" in scenarios:
        for k, v in dev.launch_cold(app).items():
            put(k, v)
    if "trace" in scenarios and hasattr(dev, "trace_cold"):
        for k, v in dev.trace_cold(app).items():
            put(k, v)
    if "warm" in scenarios:
        dev.start_ready(app)
        put("warm_start", dev.warm_start(app))
    if scenarios & {"library", "jank", "open", "search", "memory", "play"}:
        dev.start_ready(app)
    if scenarios & {"library", "jank"}:
        dev.start_ready(app)
        for i, tab in enumerate(LIB_TABS):
            if "library" in scenarios:
                put(f"lib_{tab}", dev.lib_first_item(tab, via_bottom_tab=(i == 0)))
            elif i == 0:
                dev.goto_tab("library")
            else:
                dev.tap(LIB_TABS[tab], LIB_TAB_Y, SETTLE)
            if tab == "tracks" and "jank" in scenarios:
                time.sleep(2)
                for k, v in dev.fling_jank(app).items():
                    put(k, v)
    if "open" in scenarios:
        dev.start_ready(app)
        for kind in OPENS:
            put(f"open_{kind}", dev.open_item(kind))
        time.sleep(3)
        put("memory", dev.memory(app))
    if "search" in scenarios:
        dev.start_ready(app)
        put("search", dev.search())
    if "play" in scenarios:
        dev.start_ready(app)
        put("play", dev.play())
    if "tabs" in scenarios and hasattr(dev, "tab_first_open"):
        for tab in ("settings", "search", "discover"):
            dev.start_ready(app)
            put(f"tab_{tab}", dev.tab_first_open(tab))
            if tab == "settings":
                put("home_return", dev.tab_first_open("home"))
    return res


ALL = {"cold", "trace", "warm", "library", "open", "search", "play", "jank", "tabs"}


COLD_SCENARIOS = {"cold", "trace"}


def sibling_load(serial, seconds=4):
    """Busy percentage of the emulators sharing the VM of cloud emulator `serial` (127.0.0.1:150<vm><n>)."""
    m = re.fullmatch(r"127\.0\.0\.1:150(\d)(\d)", serial)
    if not m:
        return {}
    env = dict(os.environ, ANDROID_ADB_SERVER_PORT=os.environ.get("ANDROID_ADB_SERVER_PORT", "5038"))
    res = {}
    for n in "123":
        sib = f"127.0.0.1:150{m.group(1)}{n}"
        if n == m.group(2):
            continue
        cmd = ["adb", "-s", sib, "shell", f"head -1 /proc/stat; sleep {seconds}; head -1 /proc/stat"]
        try:
            lines = subprocess.run(cmd, capture_output=True, env=env, timeout=30).stdout.decode().strip().splitlines()
            a, b = ([int(x) for x in l.split()[1:]] for l in lines[:2])
        except Exception:
            continue
        total = sum(b) - sum(a)
        idle = (b[3] + b[4]) - (a[3] + a[4])
        res[sib] = 100.0 * (total - idle) / total if total else 0.0
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("platform", choices=["android", "ios"])
    ap.add_argument("--device", default=None, help="serial or UDID; android defaults to the perf emulator 127.0.0.1:15041")
    ap.add_argument("--runs", type=int, default=5, help="interleaved runs per app for the interaction metrics")
    ap.add_argument("--cold-runs", type=int, default=10, help="interleaved runs per app for cold start and trace metrics")
    ap.add_argument("--only", default=",".join(sorted(ALL)))
    ap.add_argument("--out", default=None)
    ap.add_argument("--apps", default="upstream,port")
    ap.add_argument("--max-sibling-busy", type=float, default=25.0,
                    help="cloud emulators: refuse to start when a sibling emulator on the VM is busier than this (percent)")
    ap.add_argument("--allow-busy", action="store_true")
    ap.add_argument("--keep-data", action="store_true",
                    help="keep the port's data between runs (sign in once, warm every Library tab) like the user's upstream install, so both apps open the Library from their cache")
    ap.add_argument("--port-app", help="ios: path of the port .app (reinstalled before every run)")
    ap.add_argument("--upstream-app", help="ios: path of the upstream .app (reinstalled before every run)")
    ap.add_argument("--check-only", action="store_true", help="only report the sibling load and exit")
    args = ap.parse_args()
    if args.device is None:
        if args.platform == "ios":
            sys.exit("--device <UDID> is required for ios")
        args.device = PERF_EMULATOR
    scenarios = set(args.only.split(","))
    if not scenarios <= ALL:
        sys.exit(f"unknown scenario(s): {scenarios - ALL}")
    if args.platform == "android":
        dev = Android(args.device)
        dev.keep_data = args.keep_data
        load = sibling_load(args.device)
        log("sibling emulators busy %:", {k: round(v) for k, v in load.items()})
        busy = {k: v for k, v in load.items() if v > args.max_sibling_busy}
        if (busy and not args.allow_busy) or args.check_only:
            sys.exit(f"busy siblings {busy}: release this lease and acquire another emulator (see README)" if busy else 0)
    else:
        from bench_ios import IOS

        dev = IOS(args.device)
        dev.keep_data = args.keep_data
        if not (args.port_app and args.upstream_app):
            sys.exit("ios needs --port-app and --upstream-app")
        dev.app_paths = {"port": args.port_app, "upstream": args.upstream_app}
    apps = args.apps.split(",")
    dev.check_ready(apps)
    out = args.out or tempfile.mkdtemp(prefix=f"bench-{args.platform}-")
    os.makedirs(out, exist_ok=True)
    dev.video_dir = os.path.join(out, "videos")
    raw = {a: [] for a in ("upstream", "port")}
    raw["siblings_busy_start"] = load if args.platform == "android" else {}
    rounds = max(args.runs if scenarios - COLD_SCENARIOS else 0, args.cold_runs if scenarios & COLD_SCENARIOS else 0)
    for i in range(rounds):
        order = apps if i % 2 == 0 else apps[::-1]
        for app in order:
            mine = set(scenarios)
            if i >= args.runs:
                mine &= COLD_SCENARIOS
            if i >= args.cold_runs:
                mine -= COLD_SCENARIOS
            log(f"run {i + 1}/{rounds}: {app} {sorted(mine)}")
            dev.label = f"{app}-{i + 1}"
            try:
                r = run_app(dev, app, mine)
            except Exception as e:
                log(f"  failed: {e}")
                r = {}
            raw[app].append(r)
            log("  ", json.dumps({k: round(v, 1) for k, v in r.items()}))
            with open(os.path.join(out, "raw.json"), "w") as f:
                json.dump(raw, f, indent=1)
    dev.cleanup()
    if args.platform == "android":
        raw["siblings_busy_end"] = sibling_load(args.device)
        log("sibling emulators busy % at end:", {k: round(v) for k, v in raw["siblings_busy_end"].items()})
        with open(os.path.join(out, "raw.json"), "w") as f:
            json.dump(raw, f, indent=1)
    print_table(raw, args.platform)
    log(f"raw results: {out}/raw.json")


def print_table(raw, platform):
    rows = []
    for key, label, unit in METRICS:
        u = [r[key] for r in raw["upstream"] if key in r]
        p = [r[key] for r in raw["port"] if key in r]
        if not u and not p:
            continue
        uq, pq = quartiles(u), quartiles(p)
        um, pm = uq[1], pq[1]
        ratio = pm / um if um and pm is not None else None
        ok = "PASS" if ratio is not None and ratio <= TARGET else ("FAIL" if ratio is not None else "n/a")

        def fmt(q):
            return f"{q[1]:.0f} ({q[0]:.0f}-{q[2]:.0f})" if q[1] is not None else "-"

        rows.append((label, unit, fmt(uq), fmt(pq), f"{ratio:.2f}x" if ratio is not None else "-", ok, f"{len(u)}/{len(p)}"))
    head = ("Metric", "Unit", "Upstream median (IQR)", "Port median (IQR)", "Ratio", f"<= {TARGET}x", "n (up/port)")
    widths = [max(len(str(r[i])) for r in [head] + rows) for i in range(len(head))]
    print(f"Platform: {platform}")
    for r in [head] + rows:
        print("| " + " | ".join(str(c).ljust(widths[i]) for i, c in enumerate(r)) + " |")


if __name__ == "__main__":
    main()
