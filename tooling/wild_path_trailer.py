"""Edit the landscape YouTube trailer and a separate vertical cut from live play.

From the project root run python tooling/wild_path_trailer.py [--short].
Requires ffmpeg (libass, x264), Impact, Segoe UI, the locally captured gameplay
and the original score in build/wild-trailer. The master renders stay local.
"""
import argparse
from pathlib import Path
import subprocess
import json

WORK = Path("build/wild-trailer")
OUT = Path("build/wild-launch")
T = "build/wild-device/garden-tour.mp4"
D = "build/wild-device/garden-dragon.mp4"
R = "build/marketing/terrace-campaign/rescue-13.mp4"
F = "build/marketing/terrace-release/work/ice-edit.mp4"
A = "build/marketing/terrace-campaign/equipment-13.mp4"
W = "build/marketing/terrace-campaign/campaign-twin.mp4"
G = "build/marketing/terrace-campaign/campaign-rush.mp4"
L = "build/marketing/terrace-campaign/campaign-levels.mp4"

# Live takes from the in-game Tour, level 100 Demo, rescue and timed terraces.
# Every cut uses the original clock speed. Third column is duration in frames.
CUTS = [
    (T, 18.90, 59, "TWO VINES", "ONE SWIPE", "THORNJAW", 1),
    (T, 3.35, 47, "100 WILD", "LEVELS", "THE WILD PATH", [(T, 25.42), (T, 38.67)]),
    (R, .36, 58, "SAVE THE", "SPROUTS", "60-SECOND RESCUE", 0),
    (F, .40, 39, "FREEZE", "THE WEEDS", "ICE", 0),
    (R, 8.27, 50, "CALL IN", "A WAVE", "WATER", 0),
    (A, 2.51, 49, "PICK YOUR", "NINJA", "GEAR UP", 1),
    (G, 4.05, 76, "60 TIMED", "PUZZLES", "TERRACE GARDEN", 1),
    (T, 10.37, 36, "TURN THE", "BAMBOO", "BAMBOO SPRING", 1),
    (T, 34.65, 39, "DRAW A", "VINE", "SEED SLIDE", 1),
    (T, 14.45, 70, "STAY OUT", "OF SIGHT", "NIGHT WATCH", 0),
    (T, 30.7, 43, "ECHO THE", "PATTERN", "LOTUS ECHO", 0),
    (T, 6.69, 45, "BANK THE", "SHOT", "LEAF VOLLEY", 0),
    (T, 25.08, 54, "RIDE THE", "GOLDEN KOI", "GOLDEN CURRENT", 1),
    (T, 38.64, 49, "DEFEND", "THE BLOOM", "SAKURA SIEGE", 1),
    (D, 15.45, 64, "DODGE THE", "BEAMS", "LEVEL 100", [(T, 43.62), (D, 25.9)]),
    (D, 33.90, 65, "STRIKE THE", "HEART", "DRAGON CROWN", 0),

]
FPS = 30
TOTAL = 912
END = TOTAL - sum(c[2] for c in CUTS)
assert END >= 60, END
SFX = ['bamboo_blade_slice', 'combo_spark_slash', 'crisp_leaf_cut',
       'frozen_weed_shatter', 'wet_vine_chop']
# Cues follow hits, not scene boundaries.
HITS = [(0,.31,0,.38),(0,.77,1,.36),(1,.14,2,.4),(2,.48,2,.30),
        (2,1.25,0,.34),(3,.28,3,.3),(4,.42,4,.42),(5,.28,2,.30),
        (6,.65,4,.19),(6,2.21,1,.28),(7,.4,2,.26),(8,.56,0,.26),
        (9,.39,2,.16),(10,.34,1,.21),(11,.39,0,.34),(11,.84,1,.25),
        (12,.5,4,.42),(13,.37,2,.31),(13,1.28,0,.41),(14,.64,3,.30),
        (15,.55,0,.32),(15,1.18,1,.49),(15,1.44,3,.36),(16,.05,0,.44)]


def ts(n):
    c = round(n * 100 / FPS)
    return f"0:00:{c//100:02}.{c%100:02}"


def typography(short):
    w, h = (1080, 1920) if short else (1920, 1080)
    doc = [f"""[Script Info]
ScriptType: v4.00+
PlayResX: {w}
PlayResY: {h}
ScaledBorderAndShadow: yes
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Impact,160,&H00E7FBFF,&H00FFFFFF,&H00172A02,&H81081003,0,0,0,0,100,100,0,0,1,4,6,5,0,0,0,1
Style: Label,Segoe UI,41,&H00FFFFFF,&H00FFFFFF,&H00102400,&H99000000,-1,0,0,0,100,100,6,0,1,1,0,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"""]

    def paint(a, b, s, z=2, style="Title"):
        doc.append(f"Dialogue: {z},{ts(a)},{ts(b)},{style},,0,0,0,,{s}")

    def strike(a, b, x, y, size):
        paint(a, b, r"{\an7\pos(X,Y)\bord0\shad0\frz4\c&H193EFC&\p1\fscx1\t(0,150,\fscx100)}".replace(
            'X', str(x)).replace('Y', str(y)) + f"m 0 17 l 40 6 {size} 0 {size-75} 11 {size-30} 12 12 25 38 17", 1)

    now = 0
    for i, (_, _, n, one, two, mode, layout) in enumerate(CUTS):
        end = now + n
        if i in (0,1,2,5,6,9,12,14,16):
            # A brush of light crosses the edit in four frames.
            paint(now, now+5, r"{\an7\move(-750,0,"+str(w+200)+r",0)\bord0\shad0\alpha&H45&\c&HE1FCFF&\p1}"+
                  f"m 550 0 l 612 0 0 {h}", 5)
        if isinstance(layout, list) and not short:
            # Widescreen mosaic. Keep the middle clear for the main action.
            text = one + ' ' + two
            paint(now+1,end,r"{\move(890,872,960,855,0,145)\frz3\fs158\fax-0.12\bord10\fad(65,70)}"+text)
            strike(now+3,end,516,975,913)
        else:
            cx = 540 if short else (548 if layout else 1372)
            y = 87 if short else 461
            size = 137 if short else 200
            if not short:
                paint(now+1,end,fr"{{\pos({cx},{y-153})\frz4\c&H9EF6AD&\fad(115,55)}}"+mode,style="Label")
            for j, word in enumerate((one,two)):
                s = min(size + 16*j, int((1730 if short else 1790)/max(len(word),1)))
                color = "E7FBFF" if j==0 else "48D5FF"
                cy = y + (126 if short else 185)*j
                paint(now+1+j*3,end,fr"{{\move({cx-88*(1-2*j)},{cy+9},{cx},{cy},0,136)\frz4\fax-0.115\fs{s}\c&H{color}&\fad(55,45)\fscy115\t(0,150,\fscy100)}}"+word)
            strike(now+6,end,cx-(302 if short else 350), (292 if short else 795), (635 if short else 739))
        now = end
    if short:
        paint(now+3,TOTAL, r"{\pos(540,1610)\frz4\fax-0.1\fs115\fad(80,160)\c&H48D5FF&}THE WILD PATH")
    path = WORK / ('vertical.ass' if short else 'landscape.ass')
    path.write_text('\n'.join(doc)+'\n', encoding='utf8')
    return path.as_posix()


def crop(f):
    if f in (T,D):
        return "crop=720:944:0:310"
    if f == F:
        return "crop=586:954:66:304"
    if f == R:
        return "crop=560:854:80:351"
    if f == A:
        return "crop=560:730:80:140"
    return "crop=720:944:0:140"


def render(short):
    ins, graph, parts = [], [], []
    def add(file, *opts):
        i = ins.count('-i')
        ins.extend([*opts,'-i',str(file)])
        return i

    def shot(f, start, n, width):
        i = add(f, '-ss', str(start), '-t', str(n/30 + .15))
        graph.append(f"[{i}:v]fps=30,tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame={n},setpts=N/(30*TB),"
                     f"{crop(f)},scale={width}:{1416 if short else 1080}:force_original_aspect_ratio=increase:flags=lanczos,"
                     f"crop={width}:{1416 if short else 1080},setsar=1,format=yuv420p[raw{i}]")
        return f"[raw{i}]"

    for idx,(f,start,n,one,two,mode,layout) in enumerate(CUTS):
        part = f"[part{idx}]"
        if short:
            live = shot(f,start,n,1080)
            graph.append(live+"pad=1080:1920:0:341:color=0x051f19,drawbox=y=337:h=4:w=1080:c=0xf7cb64:t=fill,"
                              "drawbox=y=1757:h=4:w=1080:c=0xf7cb64:t=fill"+part)
        elif isinstance(layout, list):
            left, right = layout
            inputs = shot(*left,n,640)+shot(f,start,n,640)+shot(*right,n,640)
            graph.append(inputs+"hstack=inputs=3,drawbox=x=638:w=4:h=1080:c=0xffdf82:t=fill,"
                         "drawbox=x=1278:w=4:h=1080:c=0xffdf82:t=fill"+part)
        else:
            live = shot(f,start,n,824)
            graph.append(live+f"split[v{idx}][d{idx}]")
            graph.append(f"[d{idx}]scale=274:360,crop=274:270:0:'24+18*t',gblur=sigma=2.1,scale=1096:1080,"
                         f"setsar=1,drawbox=color=0x001d18@0.66:t=fill[shade{idx}]")
            side = f"[shade{idx}][v{idx}]" if layout else f"[v{idx}][shade{idx}]"
            graph.append(side+f"hstack,drawbox=x={1093 if layout else 821}:w=6:h=1080:c=0xffdf82:t=fill"+part)
        parts.append(part)
    graph.append(''.join(parts)+f"concat=n={len(parts)}:v=1:a=0[game]")
    mark = add("assets/wild_path/art/mark.webp")
    graph.append(f"[{mark}:v]scale={234 if short else 245}:-2[logo]")
    if short:
        graph.append("[game][logo]overlay=x=(W-w)/2:y=1774[branded]")
    else:
        # Keep the logo in the negative space, never over a Tour label.
        starts = [sum(c[2] for c in CUTS[:j]) for j in range(len(CUTS))]
        sign = lambda want: '+'.join(f'between(n,{s},{s+c[2]-1})' for s,c in zip(starts,CUTS) if c[-1]==want)
        graph.append(f"[game][logo]overlay=x='if({sign(1)},74,1595)':y=58:enable='{sign(0)}+{sign(1)}'[branded]")
    card = add("store-assets/wild-path-icon/Garden-Ninja-Wild-Path-1024.png" if short else
               "store-assets/wild-path/garden-ninja-banner.png", '-loop','1','-framerate','30','-t','3.5')
    if short:
        graph.append(f"[{card}:v]scale=1080:1080,pad=1080:1920:0:362:color=0x051f19[hero]")
        m = add("assets/wild_path/art/mark.webp")
        graph.append(f"[{m}:v]scale=664:-2[title]")
        graph.append("[hero][title]overlay=x=(W-w)/2:y=19[last]")
    else:
        graph.append(f"[{card}:v]scale=2160:1080:flags=lanczos,crop=1920:1080:70:0[last]")
    graph.append(f"[last]trim=end_frame={END},setpts=N/(30*TB),format=yuv420p,setsar=1[finish]")
    graph.append(f"[branded][finish]concat=n=2:v=1:a=0,ass={typography(short)},fps=30,format=yuv420p[out]")
    score = add(next(WORK.glob("music-*.wav")))
    graph.append(f"[{score}:a]aresample=48000,volume=0.90,atrim=duration=30.4,afade=t=out:st=29.40:d=1[m]")
    mix = '[m]'
    for i,(idx,offset,sfx,gain) in enumerate(HITS):
        hit = add(f"assets/audio/sfx/{SFX[sfx]}.wav")
        delay = round(1000*(sum(x[2] for x in CUTS[:idx])/FPS+offset))
        graph.append(f"[{hit}:a]aresample=48000,volume={gain},adelay={delay}:all=1[a{i}]")
        mix += f'[a{i}]'
    graph.append(mix+f"amix=inputs={len(HITS)+1}:duration=first:normalize=0,alimiter=limit=.89:level=0:latency=1[audio]")
    name = 'Short' if short else 'Trailer'
    recipe = WORK / (name+'.ffscript')
    recipe.write_text(';\n'.join(graph),encoding='utf8')
    dest = OUT / f'Garden-Ninja-Wild-Path-{name}.mp4'
    subprocess.run(['ffmpeg','-v','error','-y','-filter_complex_threads','4',*ins,'-/filter_complex',str(recipe),
                    '-map','[out]','-map','[audio]','-c:v','libx264','-threads','6','-crf','16',
                    '-preset','veryfast','-c:a','aac','-b:a','224k','-ar','48000','-ac','2',
                    '-movflags','+faststart',str(dest)], check=True)
    info = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',dest]))
    v,s = info['streams']
    assert int(v['nb_frames'])==TOTAL and abs(float(s['duration'])-TOTAL/FPS)<.05, (v['nb_frames'],s['duration'])
    print(dest, v['width'],v['height'],v['duration'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--short', action='store_true')
    render(parser.parse_args().short)
