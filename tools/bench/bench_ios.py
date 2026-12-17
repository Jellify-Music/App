import os
import re
import shutil
import signal
import statistics
import subprocess
import sys
import tempfile
import time

from bench import (
    APPS,
    FLING_SWIPES,
    HOME_REGION,
    LIST_REGION,
    OPEN_TAB,
    SCREEN_REGION,
    SEARCH_REGION,
    SEARCH_TERM,
    log,
)
from video import FPS, analyze, decode, first_change

# Layout in points on an iPhone 17 Pro (402x874).
TABS = {
    "upstream": {"home": 40, "library": 120, "search": 201, "discover": 281, "settings": 362, "y": 815},
    "port": {"home": 63, "library": 131, "search": 350, "discover": 200, "settings": 268, "y": 822},
}
LIB_TAB_Y = 86
LIB_TABS = {"artists": 50, "albums": 151, "tracks": 251, "playlists": 352}
FIRST_ITEM = {"artists": (150, 237), "albums": (150, 237), "tracks": (150, 237), "playlists": (150, 190)}
SEARCH_INPUT = {"upstream": (201, 133), "port": (170, 514)}
SETTLE = 4
SESSION = "bench-rj"


class IOS:
    platform = "ios"

    def __init__(self, udid):
        self.udid = udid
        self.tmp = tempfile.mkdtemp(prefix="bench-ios-")
        self.video_dir = None
        self.label = ""
        self.bundle = None
        self.last_frames = []
        self.last_t = None
        self.app_paths = {}
        self.keep_data = False

    def run(self, *args, timeout=120):
        return subprocess.run(args, capture_output=True, timeout=timeout).stdout.decode("utf-8", "replace")

    def check_ready(self, apps):
        for name in apps:
            if not os.path.isdir(self.app_paths.get(name, "")):
                sys.exit(f"{name}: --{name.replace('upstream', 'upstream')}-app must point to a .app folder")

    def ad(self, *args):
        return self.run("agent-device", *args, "--session", SESSION)

    def attach(self, app):
        self.bundle = APPS[app]["id"]
        self.app = app
        self.run("agent-device", "close", "--session", SESSION)
        self.run("agent-device", "open", self.bundle, "--platform", "ios", "--udid", self.udid, "--session", SESSION)

    def snapshot_ref(self, label, tries=30):
        for _ in range(tries):
            for line in self.ad("snapshot", "-i").splitlines():
                m = re.match(rf'(@e\d+) \[[^\]]+\] "{re.escape(label)}"', line)
                if m:
                    return m.group(1)
            time.sleep(1)
        raise RuntimeError(f"not on screen: {label}")

    def resume_session(self, app):
        """--keep-data: reuses the installed app's session and warms every Library tab; False when it is not signed in."""
        bundle = APPS[app]["id"]
        self.run("agent-device", "close", "--session", SESSION)
        self.run("xcrun", "simctl", "terminate", self.udid, bundle)
        self.run("xcrun", "simctl", "launch", self.udid, bundle)
        time.sleep(10)
        self.attach(app)
        for _ in range(5):
            if "recently-played-0" in self.ad("snapshot", "-i"):
                break
            time.sleep(2)
        else:
            return False
        self.tap(TABS[app]["library"], TABS[app]["y"], 2)
        for x in LIB_TABS.values():
            self.tap(x, LIB_TAB_Y, 3)
        time.sleep(5)
        return True

    def ensure_session(self, app):
        if self.keep_data and self.resume_session(app):
            return
        """Reinstall and sign in as demo: both apps share one Jellyfin device id, so signing in one revokes the other."""
        bundle = APPS[app]["id"]
        path = self.app_paths[app]
        self.run("agent-device", "close", "--session", SESSION)
        self.run("xcrun", "simctl", "terminate", self.udid, bundle)
        self.run("xcrun", "simctl", "uninstall", self.udid, bundle)
        self.run("xcrun", "simctl", "install", self.udid, path)
        self.run("xcrun", "simctl", "launch", self.udid, bundle)
        time.sleep(6)
        self.attach(app)
        self.ad("fill", self.snapshot_ref("demo.jellyfin.org/stable"), "http://127.0.0.1:8096")
        self.ad("press", self.snapshot_ref("Connect"))
        time.sleep(4)
        self.ad("fill", self.snapshot_ref("Username"), "demo")
        for _ in range(3):
            try:
                self.ad("press", self.snapshot_ref("Sign in", tries=3))
            except RuntimeError:
                pass
            for _ in range(8):
                if "recently-played-0" in self.ad("snapshot", "-i"):
                    break
                time.sleep(2)
            else:
                continue
            break
        else:
            raise RuntimeError("sign-in did not reach Home")
        time.sleep(8)

    def stop(self, app):
        self.run("xcrun", "simctl", "terminate", self.udid, APPS[app]["id"])
        time.sleep(2)

    def launch_cmd(self, app):
        return lambda: self.run("xcrun", "simctl", "launch", self.udid, APPS[app]["id"])

    def record(self, action, seconds, region, step):
        path = os.path.join(self.tmp, "step.mp4")
        if os.path.exists(path):
            os.remove(path)
        rec = subprocess.Popen(
            ["xcrun", "simctl", "io", self.udid, "recordVideo", "--codec=h264", "--force", path],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        time.sleep(2)
        action()
        time.sleep(seconds)
        rec.send_signal(signal.SIGINT)
        rec.wait(timeout=30)
        if self.video_dir:
            os.makedirs(self.video_dir, exist_ok=True)
            shutil.copy(path, os.path.join(self.video_dir, f"{self.label}-{step}.mp4"))
        frames = decode(path)
        self.last_frames = frames
        t = first_change(frames, start_s=1.5)
        self.last_t = t
        if t is None:
            log(f"    no result: no change after action ({step})")
            return None
        ms, note = analyze(frames, region, t)
        if ms is None:
            log(f"    no result: {note} ({step})")
        return ms

    def tap(self, x, y, settle=1.5):
        self.run("agent-device", "press", str(x), str(y), "--session", SESSION)
        time.sleep(settle)

    def tapper(self, x, y):
        return lambda: self.run("agent-device", "press", str(x), str(y), "--session", SESSION)

    def launch_cold(self, app):
        self.stop(app)
        ms = self.record(self.launch_cmd(app), 30, HOME_REGION, "cold")
        res = {"cold_content": ms}
        if self.last_t is not None:
            for k in range(int(self.last_t * FPS), len(self.last_frames)):
                f = self.last_frames[k]
                mean = sum(f) / len(f)
                if mean > 230:
                    res["cold_displayed"] = (k / FPS - self.last_t) * 1000
                    break
        return res

    def start_ready(self, app):
        self.stop(app)
        self.run("xcrun", "simctl", "launch", self.udid, APPS[app]["id"])
        time.sleep(8)
        self.attach(app)

    def warm_start(self, app):
        self.ad("home")
        time.sleep(3)
        return self.record(self.launch_cmd(app), 8, SCREEN_REGION, "warm")

    def goto_tab(self, tab):
        self.tap(TABS[self.app][tab], TABS[self.app]["y"], SETTLE)

    def lib_first_item(self, tab, via_bottom_tab):
        if via_bottom_tab:
            x, y = TABS[self.app]["library"], TABS[self.app]["y"]
        else:
            x, y = LIB_TABS[tab], LIB_TAB_Y
        return self.record(self.tapper(x, y), 8, LIST_REGION, f"lib-{tab}")

    def open_item(self, kind):
        tab = OPEN_TAB[kind]
        self.goto_tab("library")
        self.tap(LIB_TABS[tab], LIB_TAB_Y, SETTLE)
        ms = self.record(self.tapper(*FIRST_ITEM[tab]), 8, SCREEN_REGION, f"open-{kind}")
        self.ad("back")
        time.sleep(2)
        return ms

    def search(self):
        self.goto_tab("search")
        self.tap(*SEARCH_INPUT[self.app], 2)
        return self.record(lambda: self.ad("type", SEARCH_TERM), 8, (0.10, 0.60), "search")

    def play(self):
        return None

    def fling_jank(self, app):
        path = os.path.join(self.tmp, "fling.mp4")
        if os.path.exists(path):
            os.remove(path)
        rec = subprocess.Popen(
            ["xcrun", "simctl", "io", self.udid, "recordVideo", "--codec=h264", "--force", path],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        time.sleep(2)
        self.run("agent-device", "swipe", "200", "700", "200", "150", "--count", str(FLING_SWIPES),
                 "--pause-ms", "250", "--session", SESSION)
        time.sleep(1)
        rec.send_signal(signal.SIGINT)
        rec.wait(timeout=30)
        if self.video_dir:
            os.makedirs(self.video_dir, exist_ok=True)
            shutil.copy(path, os.path.join(self.video_dir, f"{self.label}-fling.mp4"))
        out = self.run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time",
                       "-of", "csv=p=0", path)
        ts = [float(x) for x in out.split() if x]
        gaps = [(b - a) * 1000 for a, b in zip(ts, ts[1:]) if (b - a) < 0.1]
        if len(gaps) < 20:
            return {}
        gaps.sort()
        p95 = gaps[int(len(gaps) * 0.95)]
        return {"jank_p95": p95, "jank_slow_pct": 100.0 * sum(1 for g in gaps if g > 20.0) / len(gaps)}

    def memory(self, app):
        bundle = APPS[app]["id"]
        listing = self.run("xcrun", "simctl", "spawn", self.udid, "launchctl", "list")
        m = re.search(rf"^(\d+)\s+\S+\s+UIKitApplication:{re.escape(bundle)}\[", listing, re.M)
        if not m:
            return None
        out = self.run("footprint", "-p", m.group(1))
        f = re.search(r"Footprint:\s*([\d.]+)\s*(KB|MB|GB)", out)
        if not f:
            return None
        return float(f.group(1)) * {"KB": 1 / 1024, "MB": 1, "GB": 1024}[f.group(2)]

    def cleanup(self):
        self.run("agent-device", "close", "--session", SESSION)
