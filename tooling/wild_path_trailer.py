"""Edit the landscape YouTube trailer and a separate vertical cut from live play.

From the project root run python tooling/wild_path_trailer.py [--short].
Requires ffmpeg (libass, x264), Impact, Segoe UI, the locally captured gameplay
and the original score in build/wild-trailer. The master renders stay local.
"""
import argparse
from pathlib import Path
import subprocess
import json

OUT = Path("build/wild-only")
WORK = OUT / "edit"
MUSIC = Path("build/wild-trailer")
T = "build/wild-device/garden-tour.mp4"
D = "build/wild-device/garden-dragon.mp4"

# Every shot is the Wild Path Tour or the chapter picker and Dragon Crown
# demo. The original clock speed and the captured action are unchanged.
# Layout 1 places type on the left, 0 on the right. Pairs of additional
# source times make a triptych, keeping the main take in the middle.
CUTS = [
    (T, 18.63, 63, "TWO VINES", "ONE SWIPE", "THORNJAW", 1),
    (T,  3.36, 66, "100 WILD", "LEVELS", "THE WILD PATH", [(T, 6.45), (T, 38.65)]),
    (T, 25.10, 72, "RIDE THE", "GOLDEN KOI", "GOLDEN CURRENT", 0),
    (T,  6.69, 63, "BANK THE", "SHOT", "LEAF VOLLEY", 0),
    (T, 10.65, 69, "TURN THE", "BAMBOO", "BAMBOO SPRING", 1),
    (T, 34.23, 75, "DRAW A", "VINE", "SEED SLIDE", 1),
    (T, 14.58, 81, "STAY OUT", "OF SIGHT", "NIGHT WATCH", 0),
    (T, 30.65, 69, "ECHO THE", "PATTERN", "LOTUS ECHO", 0),
    (T, 21.43, 57, "SEND IT", "BACK", "THORNJAW", 1),
    (T, 38.58, 58, "DEFEND", "THE BLOOM", "SAKURA SIEGE", 1),
    (D,   .84, 42, "THE LAST", "CHAPTER", "LEVELS 96 TO 100", 0),
    (D, 15.47, 63, "DODGE THE", "BEAMS", "DRAGON CROWN", [(D, 11.15), (D, 25.45)]),
    (D, 33.96, 67, "STRIKE THE", "HEART", "LEVEL 100", 0),
]
# Secondary live detail in landscape. The full playfield remains alongside.
# Each expression tracks contact vertically in the 824 x 1080 master shot.
DETAIL = {
    0: "130+15*t",                             # Thornjaw's jaws
    2: "135+150*clip(t-1.5,0,1)",             # koi through the lilies
    3: "168",                                  # ricochet
    5: "207+374*clip((t-1.1)/.9,0,1)",        # seed drops into the pot
    6: "125",                                  # eye opens
    8: "311-160*clip((t-.73)/.45,0,1)",       # return the thorn
    9: "315",                                  # flowering tree
    12: "179+50*clip((t-.75)/.4,0,1)",        # crown blooms
}
FPS = 30
TOTAL = 912
END = TOTAL - sum(c[2] for c in CUTS)
assert END >= 60, END
SFX = ['bamboo_blade_slice', 'combo_spark_slash', 'crisp_leaf_cut',
       'frozen_weed_shatter', 'wet_vine_chop']
# Cues follow hits, not scene boundaries.
HITS = [(0,.60,0,.4),(0,1.08,1,.28),(1,.16,2,.31),(1,1.38,2,.16),
        (2,.29,4,.4),(2,1.49,4,.25),(3,.45,0,.34),(3,1.26,1,.24),
        (4,.85,4,.23),(4,1.92,1,.18),(5,.30,2,.24),(5,2.20,1,.21),
        (6,1.03,2,.16),(7,.56,1,.14),(7,1.95,1,.18),
        (8,.91,0,.34),(8,1.21,1,.20),(9,.19,2,.3),(9,1.12,0,.32),
        (10,.06,2,.17),(11,.06,0,.28),(11,1.5,3,.19),
        (12,.36,0,.26),(12,.75,1,.37),(12,.97,3,.29),(13,.03,0,.37)]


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
        if i in (1,2,4,6,8,10,11,12):
            # A brush of light crosses the edit in four frames.
            paint(now, now+5, r"{\an7\move(-750,0,"+str(w+200)+r",0)\bord0\shad0\alpha&H45&\c&HE1FCFF&\p1}"+
                  f"m 550 0 l 612 0 0 {h}", 5)
        if isinstance(layout, list) and not short:
            # The strip under all three frames keeps the text off the action.
            text = one + ' ' + two
            paint(now+1,end,r"{\move(1000,955,1080,945,0,145)\frz2\fs144\fax-0.12\bord4\fad(65,70)}"+text)
            strike(now+3,end,609,1050,932)
        else:
            cx = 540 if short else (548 if layout else 1372)
            detail = not short and i in DETAIL
            y = 87 if short else (757 if detail else 461)
            size = 137 if short else (147 if detail else 200)
            if not short and not detail:
                paint(now+1,end,fr"{{\pos({cx},{y-153})\frz4\c&H9EF6AD&\fad(115,55)}}"+mode,style="Label")
            for j, word in enumerate((one,two)):
                s = min(size + 16*j, int((1730 if short else 1790)/max(len(word),1)))
                color = "E7FBFF" if j==0 else "48D5FF"
                cy = y + (126 if short else (138 if detail else 185))*j
                paint(now+1+j*3,end,fr"{{\move({cx-88*(1-2*j)},{cy+9},{cx},{cy},0,136)\frz4\fax-0.115\fs{s}\c&H{color}&\fad(55,45)\fscy115\t(0,150,\fscy100)}}"+word)
            strike(now+6,end,cx-(302 if short else 350), (292 if short else (1020 if detail else 795)), (635 if short else 739))
        now = end
    if short:
        paint(now+3,TOTAL, r"{\pos(540,1610)\frz4\fax-0.1\fs115\fad(80,160)\c&H48D5FF&}THE WILD PATH")
    path = WORK / ('vertical.ass' if short else 'landscape.ass')
    path.write_text('\n'.join(doc)+'\n', encoding='utf8')
    return path.as_posix()


def render(short):
    WORK.mkdir(parents=True, exist_ok=True)
    ins, graph, parts = [], [], []
    def add(file, *opts):
        i = ins.count('-i')
        ins.extend([*opts,'-i',str(file)])
        return i

    def shot(f, start, n, width):
        i = add(f, '-ss', str(start), '-t', str(n/30 + .15), '-threads', '2')
        height = 1416 if short else 840 if width == 640 else 1080
        graph.append(f"[{i}:v]fps=30:start_time=0,trim=end_frame={n},setpts=N/(30*TB),"
                     f"crop=720:944:0:310,scale={width}:{height}:flags=lanczos,setsar=1,format=yuv420p[raw{i}]")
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
            graph.append(inputs+"hstack=inputs=3,drawbox=x=638:w=4:h=840:c=0xffdf82:t=fill,"
                         "drawbox=x=1278:w=4:h=840:c=0xffdf82:t=fill,pad=1920:1080:0:0:color=0x051f19,"
                         "drawbox=y=836:h=4:w=1920:c=0xffdf82:t=fill"+part)
        else:
            live = shot(f,start,n,824)
            if idx in DETAIL:
                graph.append(live+f"split=3[v{idx}][d{idx}][text{idx}]")
                graph.append(f"[d{idx}]crop=748:428:(iw-ow)/2:'{DETAIL[idx]}',"
                             f"scale=1096:628:flags=lanczos,setsar=1[detail{idx}]")
                graph.append(f"[text{idx}]scale=274:360,crop=274:114:0:166,gblur=sigma=5,scale=1096:452,"
                             f"setsar=1,drawbox=color=0x001d18@0.76:t=fill[wash{idx}]")
                graph.append(f"[detail{idx}][wash{idx}]vstack,drawbox=y=626:h=4:w=1096:c=0xffdf82:t=fill[shade{idx}]")
            else:
                graph.append(live+f"split[v{idx}][d{idx}]")
                graph.append(f"[d{idx}]scale=274:360,crop=274:270:0:'24+18*t',gblur=sigma=4,scale=1096:1080,"
                             f"setsar=1,drawbox=color=0x001d18@0.75:t=fill[shade{idx}]")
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
        def times(layout):
            return '+'.join(
                f'between(n,{s},{s+c[2]-1})' for j,(s,c) in enumerate(zip(starts,CUTS))
                if j not in DETAIL and (2 if isinstance(c[-1], list) else c[-1]) == layout
            )
        graph.append(f"[game][logo]overlay=x='if({times(0)},1595,74)':y='if({times(2)},897,58)':"
                     f"enable='{times(0)}+{times(1)}+{times(2)}'[branded]")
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
    score = add(next(MUSIC.glob("music-*.wav")))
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
