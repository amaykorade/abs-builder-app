"""Flag jerky demo clips. Usage: python3 render/smoothness.py assets/demos/*.mp4

Per clip: frame-to-frame motion (mean abs gray diff, 200x120) and its change between frames.
- jerk: biggest jump in motion vs the median moving frame (a pop/snap); > 3.5 fails.
- fps: real frame rate; < 30 fails.
- loop: gap between last and first frame vs typical motion; > 3 fails (visible seam on repeat).
"""
import subprocess, sys
import numpy as np

W, H = 200, 120


def frames(path):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', path, '-vf', f'scale={W}:{H},format=gray', '-f', 'rawvideo', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


def fps(path):
    r = subprocess.run(['ffprobe', '-v', 'quiet', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate',
                        '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip()
    n, d = r.split('/')
    return float(n) / float(d)


def check(path):
    f = frames(path)
    m = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))
    moving = m[m > 0.05]
    typ = float(np.median(moving)) if len(moving) else 0.0
    jerk = float(np.abs(np.diff(m)).max() / typ) if typ else 0.0
    loop = float(np.abs(f[-1] - f[0]).mean() / typ) if typ else 0.0
    rate = fps(path)
    # Holds barely move, so ratios blow up on sub-visible noise: also require an absolute jump > 0.5 gray levels.
    big_jerk = jerk > 3.5 and np.abs(np.diff(m)).max() > 0.5
    big_seam = loop > 3 and loop * typ > 0.5
    bad = [k for k, v in (('jerk', big_jerk), ('fps', rate < 29.9), ('loop', big_seam)) if v]
    return rate, typ, jerk, loop, bad


if __name__ == '__main__':
    fails = 0
    for p in sys.argv[1:]:
        rate, typ, jerk, loop, bad = check(p)
        fails += bool(bad)
        print(f"{p.split('/')[-1]:32} fps {rate:4.0f}  motion {typ:5.2f}  jerk {jerk:5.2f}  loop {loop:5.2f}  {'FAIL ' + ','.join(bad) if bad else 'ok'}")
    sys.exit(1 if fails else 0)
