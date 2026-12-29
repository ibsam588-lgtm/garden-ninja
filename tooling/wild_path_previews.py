"""Cut the Garden Ninja Apple previews from local gameplay captures.

Run with Python 3.10+ from the repo, with ffmpeg (libass, libx264), ffprobe
and Georgia / Segoe UI available. No device, network, or upload is involved.
The four source recordings are from the shared gameplay views, including the
in-game Tour and final-level Demo. Keep their labels visible in both crops.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import shutil
import subprocess


ROOT = Path(__file__).resolve().parents[1]
WORK = Path("build/wild-previews")
OUTPUT = Path("store-assets/apple/previews/en-US")
TOUR = "build/wild-device/garden-tour.mp4"
DRAGON = "build/wild-device/garden-dragon.mp4"
SLICER = "build/marketing/terrace-campaign/rescue-13.mp4"
GARDEN = "build/marketing/terrace-campaign/campaign-rush.mp4"
FPS = 30

# Source time, frames of real-time action, caption. Each beat lasts 15 frames.
# Start on a double cut and match the rescue wave into the two water puzzles.
SHOTS = (
    (TOUR, 18.90, 60, "Two vines. One swipe."),
    (SLICER, .32, 60, "Slash the weeds"),
    (SLICER, 8.24, 45, "Call in a wave"),
    (GARDEN, 4.09, 90, "Water both beds"),
    (TOUR, 10.65, 60, "Turn the bamboo"),
    (TOUR, 34.63, 60, "Guide the seed"),
    (TOUR, 25.52, 45, "Ride the koi"),
    (TOUR, 31.49, 45, "Repeat the pattern"),
    (TOUR, 3.60, 60, "Leap the thorns"),
    (TOUR, 14.21, 45, "Hide in the leaves"),
    (TOUR, 6.98, 45, "Bank the shot"),
    (TOUR, 38.24, 45, "Guard the blossom"),
    (DRAGON, 15.39, 75, "Dodge the beams"),
    (DRAGON, 32.87, 120, "Strike the heart"),
)
FRAMES = sum(shot[2] for shot in SHOTS)
SECONDS = FRAMES / FPS

# Align to the actual contact frames instead of adding a generic transition
# between every shot. The recordings are silent, all sounds are game assets.
SLICE = "bamboo_blade_slice"
LEAF = "crisp_leaf_cut"
SPLASH = "wet_vine_chop"
SPARK = "combo_spark_slash"
ICE = "frozen_weed_shatter"
CUES = (
    (.32, SLICE, .31), (.74, SPARK, .24),       # Thornjaw
    (2.49, LEAF, .21), (3.18, SLICE, .23), (3.72, LEAF, .25),
    (4.56, SPLASH, .28), (4.76, ICE, .12),      # wave
    (8.04, SPARK, .13),                         # Terrace Garden
    (13.06, SPLASH, .17), (14.85, SPARK, .15),
    (18.17, LEAF, .13),
    (19.19, SLICE, .20), (19.58, SPARK, .17),
    (20.79, LEAF, .21), (21.76, SLICE, .24),
    (23.59, ICE, .18),
    (26.35, SPARK, .29), (26.63, ICE, .12),     # Dragon Crown
)


def timestamp(frames):
    cs = round(frames * 100 / FPS)
    return f"0:00:{cs // 100:02}.{cs % 100:02}"


def captions(name, width, height):
    """Set type only in the extra space outside the captured playfield."""
    phone = name == "iphone"
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Action,Georgia,{76 if phone else 72},&H00EAFAFF,&H00EAFAFF,&HAD191207,&H71160F02,-1,-1,0,0,100,100,0,0,1,0,3,5,0,0,0,1
Style: Chapter,Segoe UI,{36 if phone else 33},&H0089D8FF,&H0089D8FF,&HAD191207,&H71160F02,-1,0,0,0,100,100,5,0,1,0,2,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    x = width // 2 if phone else 740

    def add(start, end, style, label, y):
        motion = (rf"{{\move({x},{y + 16},{x},{y},0,155)\fad(55,55)}}"
                  if start else rf"{{\pos({x},{y})\fad(0,55)}}")
        lines.append(f"Dialogue: 0,{timestamp(start)},{timestamp(end)},{style},,0,0,0,,{motion}{label}")

    chapter_y, action_y = (1615, 1713) if phone else (1467, 1537)
    sections = (
        (0, 60, "WILD PATH"),
        (60, 165, "PLANTER RESCUE"),
        (165, 255, "60 TIMED TERRACES"),
        (255, 660, "WILD PATH  ·  100 LEVELS"),
        (660, FRAMES, "LEVEL 100  ·  DRAGON CROWN"),
    )
    for start, end, label in sections:
        add(start, end, "Chapter", label, chapter_y)
    start = 0
    for _, _, frames, label in SHOTS:
        add(start, min(start + frames, 792), "Action", label, action_y)
        start += frames
    add(792, FRAMES, "Action", "The crown blooms", action_y)
    path = WORK / f"{name}.ass"
    (ROOT / path).write_text(header + "\n".join(lines) + "\n", encoding="utf-8")
    return path.as_posix()


def crop(source, start):
    if source == SLICER:
        # Follow the front of the wave once the player has tapped Water.
        y = "534-270*clip((n-21)/22,0,1)" if start > 8 else "376"
        return f"crop=560:734:80:'{y}',scale=720:944:flags=lanczos"
    if source == GARDEN:
        return "crop=720:944:0:140"
    return "crop=720:944:0:310"


def video(inputs, filters, name, width, height):
    for i, (source, start, frames, _) in enumerate(SHOTS):
        inputs += ["-ss", str(start), "-t", str(frames / FPS + .2), "-threads", "2", "-i", source]
        filters.append(
            f"[{i}:v:0]fps={FPS}:start_time=0,trim=end_frame={frames},"
            f"setpts=PTS-STARTPTS,{crop(source, start)},setsar=1,format=yuv420p[v{i}]"
        )
    phone = name == "iphone"
    w, h, top = (886, 1162, 340) if phone else (1080, 1416, 0)
    feeds = "".join(f"[v{i}]" for i in range(len(SHOTS)))
    filters += [
        f"{feeds}concat=n={len(SHOTS)}:v=1:a=0,split=2[scene][wash]",
        # Soft color from the current scene fills unused display space.
        f"[wash]scale=96:126,crop={58 if phone else 94}:126,gblur=sigma=10,"
        f"scale={width}:{height},setsar=1,drawbox=c=0x001e19@0.71:t=fill[bg]",
        f"[scene]scale={w}:{h}:flags=lanczos,setsar=1[fg]",
        f"[bg][fg]overlay=x=(W-w)/2:y={top}:shortest=1[play]",
    ]
    inputs += ["-i", "assets/wild_path/art/mark.webp"]
    position = "x=(W-w)/2:y='(340-h)/2+4*sin(t*3)'" if phone else "x=52:y=1416+(184-h)/2"
    filters += [
        f"[{len(SHOTS)}:v]scale={398 if phone else 258}:-2:flags=lanczos[mark]",
        f"[play][mark]overlay={position}[brand]",
        f"[brand]ass={captions(name, width, height)},fps={FPS},setsar=1,format=yuv420p[video]",
    ]


def audio(inputs, filters):
    music = inputs.count("-i")
    inputs += ["-ss", "0.21", "-i", "assets/audio/music/wild_path.m4a"]
    filters.append(
        f"[{music}:a]atrim=duration={SECONDS},asetpts=PTS-STARTPTS,volume=.86,"
        f"afade=t=in:d=0.035,afade=t=out:st={SECONDS - 1.45}:d=1.45[music]"
    )
    for i, (time, sound, gain) in enumerate(CUES):
        inputs += ["-i", f"assets/audio/sfx/{sound}.wav"]
        filters.append(
            f"[{music + 1 + i}:a]aresample=48000,volume={gain},"
            f"adelay={round(time * 1000)}:all=1[hit{i}]"
        )
    hits = "".join(f"[hit{i}]" for i in range(len(CUES)))
    filters.append(
        f"[music]{hits}amix=inputs={1 + len(CUES)}:duration=first:normalize=0,"
        f"alimiter=limit=.83:level=0:latency=1,atrim=duration={SECONDS}[audio]"
    )


def verify(path, width, height):
    metadata = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path,
    ], cwd=ROOT))
    vid, aud = metadata["streams"]
    if not (
        (vid["width"], vid["height"]) == (width, height)
        and (vid["codec_name"], vid["pix_fmt"], vid["field_order"]) == ("h264", "yuv420p", "progressive")
        and vid["avg_frame_rate"] == "30/1" and int(vid["nb_frames"]) == FRAMES
        and float(vid["start_time"]) == 0
        and (aud["codec_name"], aud["sample_rate"], aud["channels"]) == ("aac", "48000", 2)
        and abs(float(aud["duration"]) - SECONDS) < .025
        and 15 <= float(metadata["format"]["duration"]) <= 30
        and int(metadata["format"]["size"]) < 500_000_000
    ):
        raise ValueError(f"Invalid preview {path}: {metadata}")
    print(f"{path.name} | {width}x{height} | {FRAMES} frames | {SECONDS}s | "
          f"{int(vid['bit_rate']) / 1e6:.2f} Mbps video | stereo AAC", flush=True)


def render(name, width, height):
    inputs, filters = [], []
    video(inputs, filters, name, width, height)
    audio(inputs, filters)
    dest = OUTPUT / f"{name}-gameplay.mp4"
    staged = WORK / dest.name
    subprocess.run([
        "ffmpeg", "-nostdin", "-y", "-v", "error", *inputs,
        "-filter_complex_threads", "4", "-filter_complex", ";".join(filters),
        "-map", "[video]", "-map", "[audio]", "-map_metadata", "-1", "-map_chapters", "-1",
        "-t", str(SECONDS), "-c:v", "libx264", "-preset", "medium", "-threads", "6",
        "-profile:v", "high", "-level:v", "4.0", "-b:v", "11M", "-maxrate", "12M",
        "-bufsize", "24M", "-c:a", "aac", "-b:a", "256k", "-ac", "2", "-ar", "48000",
        "-movflags", "+faststart", staged,
    ], check=True, cwd=ROOT)
    verify(staged, width, height)
    (ROOT / staged).replace(ROOT / dest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    if not args.verify_only:
        (ROOT / WORK).mkdir(parents=True, exist_ok=True)
        (ROOT / OUTPUT).mkdir(parents=True, exist_ok=True)
        render("iphone", 886, 1920)
        render("ipad", 1200, 1600)
    else:
        verify(OUTPUT / "iphone-gameplay.mp4", 886, 1920)
        verify(OUTPUT / "ipad-gameplay.mp4", 1200, 1600)

    # Both Duo slots in this project's Apple manifest take the phone movie
    # dimensions. Reuse the exact encoded frames without another generation.
    manifest = json.loads((ROOT / OUTPUT.parent.parent / "duo-manifest.json").read_text())
    for group in manifest["groups"]:
        if group["preview_dimensions"] != [886, 1920]:
            raise ValueError(f"Preview dimensions changed for {group['display']}")
        path = OUTPUT / f"{group['display'].lower()}-gameplay.mp4"
        if not args.verify_only:
            shutil.copyfile(ROOT / OUTPUT / "iphone-gameplay.mp4", ROOT / path)
        verify(path, *group["preview_dimensions"])


if __name__ == "__main__":
    main()
