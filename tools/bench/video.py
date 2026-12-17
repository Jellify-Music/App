import subprocess

W, H, FPS = 108, 240, 30
PIXEL_DELTA = 40
READY_FRACTION = 0.003
SETTLE_SECONDS = 0.5


def decode(path):
    raw = subprocess.run(
        [
            "ffmpeg", "-loglevel", "error", "-i", path,
            "-vf", f"fps={FPS},scale={W}:{H}:flags=area,format=gray,tpad=stop_mode=clone:stop_duration=2",
            "-f", "rawvideo", "-",
        ],
        capture_output=True, check=True,
    ).stdout
    n = W * H
    return [raw[i : i + n] for i in range(0, len(raw) - n + 1, n)]


def _bad(a, b, y0, y1):
    lo, hi = y0 * W, y1 * W
    a, b = a[lo:hi], b[lo:hi]
    if a == b:
        return 0.0
    return sum(1 for x, y in zip(a, b) if abs(x - y) > PIXEL_DELTA) / (hi - lo)


def analyze(frames, region, action_s):
    """Milliseconds from the action (action_s into the video) until `region` matches the final frame for good."""
    ka = int(action_s * FPS)
    y0, y1 = int(region[0] * H), int(region[1] * H)
    final = frames[-1]
    if len(frames) < ka + FPS * 2:
        return None, "video too short"
    if _bad(frames[ka - 1], final, y0, y1) < 0.01:
        return None, "region did not change"
    window = int(SETTLE_SECONDS * FPS)
    bad = [_bad(f, final, y0, y1) for f in frames[ka:]]
    for i in range(len(bad) - window):
        if max(bad[i : i + window]) < READY_FRACTION:
            return i * 1000.0 / FPS, ""
    return None, "region never settled"


def first_change(frames, start_s=1.2, top=0.05, fraction=0.002):
    """Seconds into the video at which the screen first changes after `start_s`."""
    t = int(top * H)
    for k in range(int(start_s * FPS), len(frames)):
        if _bad(frames[k], frames[k - 1], t, H) > fraction:
            return k / FPS
    return None
