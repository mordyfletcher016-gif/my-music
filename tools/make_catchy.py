"""Catchy pacer tracks, each built around its own written hook. Usage: python3 make_catchy.py OUTDIR FFMPEG [style ...]
One beat is one footstep. A phrase is 8 steps cut into 16 slots. In a tune, 0-9 and a-c are notes of the scale (7 is the
octave), - holds the note and . is a rest. The hook goes: first line, second line, first line again, last line."""
import sys, subprocess, json, os, re
import numpy as np
from multiprocessing import Pool
from scipy.signal import fftconvolve
from make_pacers import SR, hz, lp, hp, tone
from make_world import voice, partials, drumkit
MIN, MAJ = (0,2,3,5,7,8,10), (0,2,4,5,7,9,11)
# steps a minute, title, scale, chords, then the tune: first line, second line, last line, verse
SONGS = {
 'party': [
  (100,'Block Party Stroll',MIN,'0526','4-.4 .5-4 -2-. 0-2-','4-.4 .5-4 -7-. 6-4-','5-.5 .4-2 -4-. 0---','0.0. 2.0. ..4. 2...'),
  (115,'Hands Up High',MAJ,'0453','2.2. 2-4- .2-1 -0..','2.2. 2-4- .5-4 -2..','3.3. 3-2- .1-1 -0..','0..0 ..1. 2..2 ..1.'),
  (135,'Make Some Noise',MIN,'0656','7--7 .6-4 ..4. 6-4.','7--7 .6-9 ..8. 7-6.','4--4 .5-4 ..2. 0---','0.0. .0.0 ..0. 4.2.'),
  (150,'Big Grin',MAJ,'5304','4-2. 4-2. 4-5- 4-..','4-2. 4-2. 1-2- 0-..','3-2. 3-2. 1-4- 0---','5..5 ..4. 2..2 ..4.'),
  (165,'Lemonade Rush',MIN,'0526','0.2. 4--4 .5.4 2-4-','0.2. 4--4 .7.6 4-2-','5.4. 2--4 .2.1 0---','0..0 ..2. 4..4 ..2.'),
  (180,'Rocket Shoes',MAJ,'0453','4.4. 2.4. 7--- 4.2.','4.4. 2.4. 8--- 7.4.','5.5. 4.2. 1--- 0---','0... 2... 4.2. 0...'),
  (195,'Confetti Cannon',MIN,'0656','4--- 2-4- 7--- 6-4-','5--- 4-2- 4--- ....','5--- 4-2- 0--- ....','0.0. 2... 0.0. 4...'),
  (215,'Turbo Smile',MAJ,'5304','2-4- 5--- 4-2- 4---','2-4- 7--- 5-4- 2---','2-4- 5--- 2-1- 0---','5... 4... 2... 4...'),
  (240,'Lightspeed Party',MIN,'0526','7--- 6-7- 4--- --2-','5--- 4-5- 2--- --4-','2--- 4-2- 0--- ----','0... 2... 4... 2...')],
 'pop': [
  (100,'Cassette Summer',MAJ,'0354','4-5- 4-2. .2-4 -2..','4-5- 7-4. .4-5 -4..','3-2- 1-2. .1-1 -0..','2.2. 1.0. ..2. 1...'),
  (115,'Neon Postcard',MIN,'0526','0-4- .4-2 -4-. 2-1.','0-4- .4-6 -4-. 2-4.','5-4- .2-1 -2-. 0---','4..4 ..2. 4..5 ..4.'),
  (135,'Rooftop Radio',MAJ,'5304','7-.7 .7-5 -4-. 5---','7-.7 .7-9 -8-. 7---','5-.5 .4-2 -1-. 0---','2.4. .4.2 ..4. 5...'),
  (150,'Polaroid Hearts',MAJ,'0453','2--4 .2-- 1--2 .0..','2--4 .7-- 5--4 .2..','3--4 .2-- 1--1 .0--','4.2. 4.2. 5.4. 2...'),
  (165,'Midnight Arcade',MIN,'0656','4.4. 7-4. 6-4- 2---','4.4. 7-9. 8-7- 6---','5.5. 4-2. 4-1- 0---','0.2. 4... 0.2. 4.2.'),
  (180,'Skyline Chase',MIN,'5600','7--- 4-5- 6-5- 4---','7--- 4-5- 9-8- 7---','5--- 4-2- 1-2- 0---','0..4 ..2. 0..5 ..4.'),
  (195,'Electric Weekend',MAJ,'0354','4--- 4-5- 4-2- 0---','4--- 4-5- 7--- 5-4-','3--- 2-1- 0--- ----','0... 4... 2... 4...'),
  (215,'Laser Tag',MIN,'0526','4-2- 4-7- 6--- 4---','4-2- 4-7- 9--- 7---','5-4- 2-1- 0--- ----','0... 2... 4... 0...'),
  (240,'Hyper Heart',MAJ,'0453','7--- 5--- 4-5- 4-2-','7--- 9--- 8--- 7---','5--- 4--- 1--- 0---','2... 4... 2... 0...')],
 'disco': [
  (100,'Velvet Stroll',MIN,'0362','0.2. 3.4- .4.3 2-0.','0.2. 3.4- .6.4 3-4.','5.4. 3.2- .1.1 0---','0... .2.0 ..0. 2.3.'),
  (115,'Mirror Ball Walk',MIN,'0304','7-.4 .6-4 .3-4 .2..','7-.4 .6-9 .8-7 .6..','4-.3 .2-1 .2-1 .0..','0..0 ..2. 3..3 ..2.'),
  (135,'Platform Soles',MIN,'0362','4.4. .4-6 .4.. 2-4.','4.4. .4-7 .6.. 4-2.','5.5. .4-3 .2.. 0---','0..2 .0.. 0..3 .2..'),
  (150,'Glitter Lane',MAJ,'0514','4--5 .4-2 .0.2 .4..','4--5 .4-7 .5.4 .2..','3--4 .3-2 .1.1 .0--','2.0. .2.. 2.0. .4..'),
  (165,'Saturday Sprint',MIN,'0526','7.7. 6.4- ..4. 5.4.','7.7. 6.9- ..8. 7.6.','5.5. 4.2- ..1. 0---','0..0 .2.. 0..0 .4..'),
  (180,'Boogie Bolt',MAJ,'5304','5-4- 2.4. .2.4 5-..','5-4- 2.4. .7.5 4-..','3-2- 1.2. .1.1 0---','5..4 ..2. 5..4 ..2.'),
  (195,'Strobe Light',MIN,'0656','4-4- 2-4- 6--- 4---','4-4- 2-4- 7--- 6---','5-5- 4-2- 0--- ----','0... 0.2. 0... 4...'),
  (215,'Roller Rink',MAJ,'0453','2--- 4-2- 5-4- 2---','2--- 4-2- 7--- 5---','3--- 2-1- 0--- ----','0... 2... 4... 2...'),
  (240,'Dancefloor Dash',MIN,'0362','7--- 4--- 6-4- 3-4-','7--- 4--- 9--- 8---','5--- 4-2- 0--- ----','0... 3... 2... 0...')]}
ROOT = {'party':(57,59,55),'pop':(60,57,62),'disco':(57,55,60)}
def notes(line):
    """A line of tune as (slot, length in slots, scale note)."""
    line = line.replace(' ', ''); assert len(line) == 16, line; out = []
    for i, c in enumerate(line):
        if c in '-.': continue
        n = 1
        while i+n < 16 and line[i+n] == '-': n += 1
        out.append((i, n, int(c, 16)))
    return out
def supersaw(m, d, cut):
    n = int(d*SR); t = np.arange(n)/SR; x = np.zeros(n)
    for det, g in ((-.007,.7),(-.003,.9),(0,1),(.004,.9),(.0075,.7)):
        f = hz(m)*(1+det)
        for k in range(1, int(min(cut*2, SR*.45)/f)+1): x += g*np.sin(2*np.pi*k*f*t+k*k*.7+det*900*k)/k/(1+(k*f/cut)**4)**.5
    q = min(n, int(.02*SR)); x *= np.minimum(1, t/.005)*(.7+.3*np.exp(-t/.15)); x[n-q:] *= np.linspace(1, 0, q); return x*.3
def synth(m, d):
    n = int(d*SR); t = np.arange(n)/SR; f = hz(m); ph = f*t+.006*f/(2*np.pi*5.5)*np.minimum(1, t/.3)*np.sin(2*np.pi*5.5*t); x = np.zeros(n)
    for k in range(1, int(min(9000, SR*.45)/f)+1): x += np.sin(np.pi*k*.3)/k*np.sin(2*np.pi*k*ph)/(1+(k*f/3800)**4)**.5
    q = min(n, int(.02*SR)); x *= np.minimum(1, t/.006)*(.75+.35*np.exp(-t/.12)); x[n-q:] *= np.linspace(1, 0, q); return x*.75
def render(job):
    style, k, out, ff = job; bpm, title, scale, prog, *lines = SONGS[style][k]; R = np.random.default_rng(4000+k*17+len(style))
    b = 60/bpm; root = ROOT[style][k % 3]; kit = drumkit(R); fast = bpm > 188; secs = max(9, round(195*bpm/60/32)); phr = secs*4; N = round(phr*8*b*SR); cache = {}
    first, second, final, verse = map(notes, lines); hook = [first, second, first, final]
    # intro, then hook, verse, lift and hook again. The hook is never far away, and always ends the song
    F = (['i']+['H','V','P','H','K','P','H','V','H','P']*4)[:secs-2]+['P','H']
    if F[-3] == 'P': F[-3] = 'V'
    bus = {q: np.zeros((2, N+SR)) for q in ('step','drum','bass','comp','pad','lead','send')}; deg = lambda d: scale[d % 7]+12*(d//7)
    def add(where, x, beat, g, pan=0., send=0.):
        s = int(round(beat*b*SR)); e = min(s+len(x), N+SR)
        if s >= N: return
        for ch, a in ((0, np.cos((pan+1)*np.pi/4)*1.41), (1, np.sin((pan+1)*np.pi/4)*1.41)):
            bus[where][ch, s:e] += x[:e-s]*g*a
            if send: bus['send'][ch, s:e] += x[:e-s]*g*a*send
    def v(kind, m, d):
        q = (kind, m, round(d, 2))
        if q not in cache: cache[q] = supersaw(m, d, 3600) if kind == 'super' else supersaw(m, d, 1300) if kind == 'pad' else synth(m, d) if kind == 'synth' else tone(m, d, 'square', 2600)*np.exp(-np.arange(int(d*SR))/SR/.09) if kind == 'arp' else voice(kind, m, d, R)
        return cache[q]
    chord_at = lambda p, sl: int(prog[p % 4]) if fast else int(prog[(p*2+sl//8) % 4])      # one chord every 4 steps, or 8 when fast
    LEAD = {'party':'super','pop':'synth','disco':'strings'}[style]; DOUBLE = {'party':'pluck','pop':'bellkeys','disco':'brass'}[style]; SOFT = {'party':'keys','pop':'bellkeys','disco':'keys'}[style]; RIFF = {'party':'pluck','pop':'marimba','disco':'guitar'}[style]
    BASS = {'party':'.7.7.7.7.7.7.7.7','pop':'7777777777777777','disco':'7575757575757575'}[style]
    COMP = {'party':('montuno','7..7..7...7..7..'),'pop':('keys','7.....7...7.....'),'disco':('skank','..7.7..7..7.7.77')}[style]
    def fit(c, d, long):       # a long note that rubs against the chord moves to the nearest chord note
        pcs = [deg(c+x) % 12 for x in (0,2,4)]; pc = deg(d) % 12
        if not long or pc in pcs or not any((pc-z) % 12 in (1,11) for z in pcs): return d
        return min((d-1, d+1), key=lambda z: (deg(z) % 12 not in pcs, -z))
    def play(line, p, kind, g, up=0, pan=0., send=.3, where='lead', third=False):
        for sl, ln, d in line:
            c = chord_at(p, sl); d = fit(c, d, ln > 2); m = key+up+deg(d)
            if third:          # harmony: the nearest chord note below the tune
                m = max(z for z in (key+up+deg(c+x)+o for x in (0,2,4) for o in (-24,-12,0,12)) if z < m-2)
            add(where, v(kind, m, max(.09, ln/2*b*.94)), p*8+sl/2, g*(1 if sl % 4 == 0 else .9), pan, send)
    crowd = 0
    for p in range(phr):
        s = p//4; sec, pos = F[s], p % 4; key = root+(2 if s >= secs-2 else 0); lift = sec == 'P'; big = sec == 'H'; soft = sec == 'K'; intro = sec == 'i'; crowd = F[:s].count('H')
        for q in range(8): add('step', kit['step'], p*8+q, .8 if soft else 1. if q % 2 == 0 else .93)     # one per footstep, always
        if pos == 0 and p and sec in 'HVK': add('drum', kit['crash'], p*8, .8 if big else .45, .15, .3)
        # drums
        back = (2,6) if fast else (1,3,5,7); hit = 'snare' if style == 'pop' else 'clap'
        if not soft and not (intro and pos < 2):
            for q in back:
                add('drum', kit[hit], p*8+q, .95 if big else .7, 0, .25 if style == 'pop' else .12)
                if big and style != 'disco': add('drum', kit['clap' if style == 'pop' else 'snare'], p*8+q, .4, 0, .1)
        for sl in range(16):
            if sl % 2 and not soft: add('drum', kit['chimta' if style != 'pop' else 'hat'], p*8+sl/2, .75 if big else .5, .2)
            if (big or sec == 'V' or soft and pos > 1) and (not fast or sl % 2 == 0): add('drum', kit['shaker'], p*8+sl/2, (.5,.8,.6,.8)[sl % 4] if style == 'disco' else .4, -.35)
        if style == 'disco' and big: [add('drum', kit['conga'], p*8+sl/2, g, .4, .1) for sl, g in ((3,.3),(6,.45),(7,.3),(11,.3),(14,.45),(15,.35))]
        if style == 'party' and big: [add('drum', kit['cowbell'], p*8+sl/2, .28, -.4, .1) for sl in (0,3,6,10,12)]
        if pos == 3 and sec in 'HV': [add('drum', kit['snare'], p*8+6+j/2, .35+.12*j, .1, .15) for j in range(4)]
        if lift:                # roll and rising air into the hook
            for j in range(16 if pos < 2 or fast else 32):
                n = 16 if pos < 2 or fast else 32
                if pos < 2 and j % 2: continue
                add('drum', kit['snare'], p*8+j*8/n, .1+.13*(pos+j/n), 0, .15)
            if pos == 0:
                n = int(32*b*SR); t = np.arange(n)/n; w = R.normal(0, 1, n); add('pad', (hp(w, 5000)*t**2+hp(lp(w, 3000), 900)*t**3*.6)*np.minimum(1, (1-t)*200)*.12, p*8, 1, 0, .2)
        # bass
        if not intro or pos > 1:
            for sl, c in enumerate(BASS):
                if c == '.' or soft and sl % 8 or lift and sl % 4: continue
                m = key+deg(chord_at(p, sl))-24; m += 12 if m < 33 else 0; m -= 12 if m > 45 else 0; d = b*(3.6 if soft else 1.7 if lift else .46)
                if style == 'disco' and sl % 2 and not (soft or lift): m += 12
                if style == 'pop' and sl in (7,15): m += 12
                n = int(d*SR); x = partials(hz(m), n, [(1,1),(2,.55),(3,.32),(4,.2),(5,.12),(6,.08)], [d*2,d*1.2,d*.8,d*.6,d*.4,d*.3], 0, .005, .015); add('bass', x, p*8+sl/2, .85*int(c)/7)
        # chords
        kind, pat = COMP
        for sl, c in enumerate(pat):
            if c == '.' or soft and pos < 2 or intro and pos < 1 or lift: continue
            for u, x in enumerate((0,2,4)):
                m = key+deg(chord_at(p, sl)+x); m -= 12 if m > key+12 else 0; add('comp', v(kind, m+(0 if style == 'party' else 12 if style == 'disco' else 0), b*.7), p*8+sl/2, .5, (-.4,.4,0)[u], .2)
        if style == 'pop' and sec in 'HVP':
            for sl in range(0, 16, 2 if fast else 1): m = key+12+deg(chord_at(p, sl)+(0,2,4,7)[(sl//(2 if fast else 1)) % 4]); add('comp', v('arp', m, b*.48), p*8+sl/2, .22, .45 if sl % 2 else -.45, .3)
        for half in ((0,) if fast else (0,8)):
            for u, x in enumerate((0,2,4)):
                m = key+deg(chord_at(p, half)+x); m -= 12 if m > key+9 else 0; add('pad', v('pad' if style != 'disco' else 'strings', m, b*(7.9 if fast else 3.95)), p*8+half/2, .5 if big else .7 if soft or lift else .35, (-.5,.5,0)[u], .3)
        # the tune
        if big:
            line = hook[pos]; play(line, p, LEAD, .55, 12); play(line, p, DOUBLE, .3, 12 if style != 'disco' else 0, -.3)
            if crowd: play(line, p, LEAD, .24, 12, .35, third=True)
            if crowd > 1: play(line, p, 'pluck' if style == 'disco' else 'bellkeys', .2, 24, .3)
        elif sec == 'V': play(verse, p, RIFF, .55, 12 if style != 'disco' else 0, .1); pos == 3 and play([n for n in final if n[0] > 7], p, DOUBLE, .28, 12)
        elif soft: play(hook[pos], p, SOFT, .7, 12, 0, .45)
        elif intro: play(hook[pos], p, 'pluck', .4+.05*pos, 12, 0, .4)
        elif lift: play([n for n in first if n[0] < 8]+[(sl+8, ln, d) for sl, ln, d in first if sl < 8 and sl+ln <= 8], p, 'pluck', .35+.07*pos, 12, 0, .4)
    send = bus['send']; n = int(round(.75*b*SR)); e = np.zeros_like(send)
    for q, g in enumerate((.32,.15,.06), 1): e[:, n*q:] += send[::(-1)**q, :-n*q]*g
    ir = R.normal(0, 1, (2, SR))*np.exp(-np.arange(SR)/SR/.24); ir = np.stack([lp(hp(z, 350), 6000) for z in ir]); ir /= np.sqrt((ir**2).sum(1, keepdims=True))
    wet = np.stack([fftconvolve(send[z]+e[z]*.5, ir[z])[:N+SR] for z in (0,1)])*.45
    ph = (np.arange(N+SR)/SR/b) % 1; pump = lambda a: 1-a*np.exp(-ph/.13)
    lev = lambda x, r: x*(r/max(1e-6, np.sqrt((x**2).mean())))
    mix = lev(bus['step'], .115)+lev(bus['drum'], .068)+lev(bus['bass'], .085)*pump(.45)+lev(bus['comp'], .052)*pump(.4)+lev(bus['pad'], .045)*pump(.6)+lev(bus['lead'], .1)*pump(.2)+lev(e+wet, .03)*pump(.4)
    y = np.stack([hp(z, 28) for z in mix[:, :N]]); y /= np.percentile(np.abs(y), 99.8); y = np.tanh(y*1.05); y /= np.abs(y).max()/.93; q = int(.02*SR); y[:, -q:] *= np.linspace(1, 0, q)
    raw = ['-f','s16le','-ar',str(SR),'-ac','2','-i','-']; pcm = (y.T*32767).astype('<i2').tobytes()
    log = subprocess.run([ff,'-v','info',*raw,'-af','ebur128','-f','null','-'], input=pcm, capture_output=True).stderr.decode(); gain = -13.5-float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])
    slug = f'{style}-{bpm}'; subprocess.run([ff,'-v','error','-y',*raw,'-af',f'volume={gain}dB,alimiter=limit={.66 if bpm < 130 else .76}:level=false','-b:a','72k','-metadata',f'title={title}','-metadata',f'artist=Pacer {bpm}',f'{out}/{slug}.mp3'], input=pcm, check=True)
    np.save(f'{os.environ["DBG"]}/{slug}.npy', np.stack([lev(bus[q], .1)[:, :N].mean(0).astype('f4') for q in ('step','lead')])) if os.environ.get('DBG') else 0
    return dict(id=slug, bpm=bpm, t=title, dur=round(N/SR, 1), v=style, form=''.join(F))
if __name__ == '__main__':
    out, ff = sys.argv[1:3]; only = sys.argv[3:]; jobs = [(s, k, out, ff) for s in SONGS if not only or s in only for k in range(9)]
    with Pool(max(1, min(4, os.cpu_count()))) as p: r = p.map(render, jobs, chunksize=1)
    json.dump(r, open(os.environ.get('LIST', 'catchy.json'), 'w')); print(len(r), 'tracks', round(sum(x['dur'] for x in r)/60), 'min')
