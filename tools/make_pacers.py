"""Composes and renders the pacer tracks. Usage: python3 make_pacers.py OUTDIR FFMPEG
Every beat (one kick) is one footstep, so a track's BPM is its steps per minute."""
import sys, subprocess, json, os, re
import numpy as np
from multiprocessing import Pool
from scipy.signal import fftconvolve, butter, sosfilt
SR = 32000
TRACKS = [  # bpm, title, style, root midi, progression, seed
 (130,'First Light','house',57,0,11),(130,'Porch Steps','afro',55,1,12),(135,'Easy Does It','funk',52,2,13),(135,'Paper Kites','wave',57,3,14),
 (140,'Loose Laces','afro',53,0,15),(140,'Milk Round','house',55,2,16),(145,'Towpath','wave',52,1,17),(145,'Lemon Squash','funk',57,3,18),
 (150,'Second Wind','house',50,3,19),(150,'Market Day','afro',57,2,20),(155,'Long Shadows','wave',55,0,21),(155,'Pocket Change','chip',52,1,22),
 (160,'Green Lights','house',53,1,23),(160,'Bridge Repeat','break',57,0,24),(165,'River Loop','wave',50,2,25),(165,'Hot Pavement','afro',52,3,26),
 (170,'Clean Air','break',55,3,27),(170,'Rail Line','house',57,1,28),(175,'Negative Split','wave',53,3,29),(175,'Arcade Mile','chip',57,0,30),
 (180,'One Eighty','house',52,0,31),(180,'Fast Feet','break',50,2,32),(185,'Downhill','chip',55,3,33),(185,'Tailwind','wave',57,2,34),
 (190,'Bell Lap','break',53,1,35),(190,'Red Shoes','house',55,3,36),(195,'Last Hundred','chip',50,2,37),(195,'Finish Line','break',57,3,38),
 (210,'Final Kick','wave',52,3,39),(210,'Spikes On','chip',55,0,40),(225,'Photo Finish','break',52,1,41),(225,'Lane Four','house',57,2,42),(240,'Flat Out','chip',53,2,43),(240,'Starting Gun','wave',50,0,44),
 (100,'Slow Morning','house',55,1,45),(100,'Park Bench','afro',53,3,46),(110,'Window Shopping','funk',57,2,47),(110,'Long Way Home','wave',52,3,48),(120,'Dog Walk','afro',55,1,49),(120,'Sunday Best','house',57,2,50)]
PROG = [[(0,3,7,10),(8,12,15,19),(3,7,10,14),(10,14,17,20)],[(0,4,7,11),(9,12,16,19),(5,9,12,16),(7,11,14,17)],
        [(0,3,7,10),(5,8,12,15),(8,12,15,19),(7,10,14,17)],[(0,4,7,14),(7,11,14,17),(9,12,16,19),(5,9,12,16)]]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
lp = lambda x, f, o=2: sosfilt(butter(o, min(f, SR*.45), 'low', fs=SR, output='sos'), x)
hp = lambda x, f, o=2: sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def tone(m, d, kind, cut):
    """Additive, so no aliasing."""
    n = int(d*SR); t = np.arange(n)/SR; f = hz(m); x = np.zeros(n)
    for k in range(1, int(min(cut*2.2, SR*.45)/f)+1):
        if kind in ('square','tri') and k % 2 == 0: continue
        a = 1/k if kind != 'tri' else 1/k**2
        a /= (1+(k*f/cut)**4)**.5
        for det in ((-.0035,.0035) if kind == 'saw' else (0,)): x += a*np.sin(2*np.pi*k*f*(1+det)*t + k*1.7*(det > 0))
    return x * (.5 if kind == 'saw' else 1)
def env(n, a, tau, rel=.012):
    t = np.arange(n)/SR; e = np.minimum(1, t/a)*np.exp(-t/tau); r = min(n, int(rel*SR)); e[n-r:] *= np.linspace(1, 0, r); return e
def render(job):
    i, out, ff = job; bpm, title, style, root, prog, seed = TRACKS[i]
    R = np.random.default_rng(seed); b = 60/bpm; bars = round(160*bpm/240/8)*8; N = round(bars*4*b*SR)
    at = lambda beat: int(round(beat*b*SR))
    bus = {k: np.zeros((2, N+SR)) for k in ('drum','bass','music','send')}; cache = {}
    def add(where, x, beat, g=1., pan=0., send=0.):
        s = at(beat); e = min(s+len(x), N+SR); y = x[:e-s]*g; l, r = np.cos((pan+1)*np.pi/4)*1.41, np.sin((pan+1)*np.pi/4)*1.41
        bus[where][0, s:e] += y*l; bus[where][1, s:e] += y*r
        if send: bus['send'][0, s:e] += y*l*send; bus['send'][1, s:e] += y*r*send
    def note(m, d, kind, cut, a, tau):
        k = (m, round(d, 3), kind, cut, a, tau)
        if k not in cache: x = tone(m, d, kind, cut); cache[k] = x*env(len(x), a, tau)
        return cache[k]
    # drums
    t = np.arange(int(.28*SR))/SR; kick = np.sin(2*np.pi*(48*t + 150*.028*(1-np.exp(-t/.028))))*np.exp(-t/.09); kick[:160] += R.normal(0,.25,160)*np.linspace(1,0,160)
    kick *= np.minimum(1, np.arange(len(kick))[::-1]/300)
    noise = R.normal(0, 1, SR); T = np.arange(SR)/SR
    clap = lp(hp(noise, 900), 7000)*(np.exp(-T/.055)+.6*np.exp(-((T-.012)/.004)**2)); clap = clap[:SR//4]*.5
    snare = (hp(noise, 1500)*np.exp(-T/.06)*.5+np.sin(2*np.pi*190*T)*np.exp(-T/.05)*.7)[:SR//4]
    hat = (hp(noise, 7000)*np.exp(-T/.018))[:SR//10]*.6; ohat = (hp(noise, 6500)*np.exp(-T/.07))[:SR//4]*.5; shk = hp(noise, 5000)[:SR//16]*np.hanning(SR//16)*.35
    rim = (np.sin(2*np.pi*820*T)*np.exp(-T/.012)+np.sin(2*np.pi*1210*T)*np.exp(-T/.008))[:SR//12]*.6
    crash = (hp(noise, 4000)*np.exp(-T/.35)*np.minimum(1, (1-T)/.1))*.4
    fast = bpm > 162   # above this, 16th notes blur, so parts use 8ths
    P = PROG[prog]; form = bars//8
    # sections of 8 bars: level of energy, with lead or not
    kinds = {10:'iabBdabBcB',11:'iabBdaabBcB',12:'iabBdaabBcaB',13:'iabBdabBcabBB',14:'iabBdaabBcabBB',15:'iabBdaabBcaabBB',16:'iabBdaabBcaabBBB'}
    F = kinds.get(form) or ('iabBdabBcabBdabB'*2)[:form]
    # motif: two bars of rhythm + contour, answered with a different ending
    slots = [s/2 for s in range(16)]; keep = sorted(R.choice(16, 7, replace=False)); keep = sorted(set(keep) | {0})
    contour = np.cumsum(R.choice([-1,1,1,-2,2], len(keep))); contour2 = contour.copy(); contour2[-3:] += R.choice([-2,2,3])
    scale = [0,3,5,7,10] if prog in (0,2) else [0,2,4,7,9]
    deg = lambda d: scale[d % 5] + 12*(d//5)
    def chordy(m, ch):  # pull strong beats onto the chord
        c = [root+12+x+o for x in ch for o in (-12,0,12)]; return min(c, key=lambda x: (abs(x-m), x))
    lead = {'house':('saw',3000,.22),'afro':('tri',5000,.16),'funk':('square',2200,.18),'wave':('saw',2400,.4),'chip':('square',5000,.2),'break':('tri',4500,.35)}[style]
    bassoct = -12 if root >= 53 else 0
    for bar in range(bars):
        sec = F[bar//8]; pos = bar % 8; ch = P[bar % 4]; B = bar*4; last = pos == 7
        full = sec in 'abB'; quiet = sec == 'd'; intro = sec == 'i'
        br = ch[0] if ch[0] < 7 else ch[0]-12; bm = root+bassoct+br
        if pos == 0 and sec in 'abBd' and bar: add('drum', crash, B, .35, .2, .3)
        for q in range(4):   # one kick per footstep, always
            add('drum', kick, B+q, .95 if not quiet else .7)
            if quiet or intro and pos < 4: add('drum', rim, B+q, .16, -.35 if q % 2 else .35)
            if q % 2 and not quiet and not (intro and pos < 4): add('drum', snare if style in ('break','wave','chip') else clap, B+q, .5, 0, .12)
            if full or intro:
                add('drum', ohat if style in ('house','wave') else hat, B+q+.5, .33, .15)
                if style in ('afro','funk') or not fast: [add('drum', shk, B+q+k/4, [.5,.25,.4,.3][k], -.3) for k in range(4) if not (fast and k % 2)]
            if style == 'break' and full:
                add('drum', hat, B+q, .2, -.2)
                if q == 2: add('drum', snare, B+q+.5, .22, .1)
        if style == 'afro' and not intro: [add('drum', rim, B+x, .3, .4, .15) for x in (0,.75,1.5,2.5,3)]
        if last and sec != 'd': [add('drum', snare, B+2+k/2, .18+.09*k, 0, .1) for k in range(4)]
        if sec == 'c': [add('drum', snare, B+k/2, .06+.03*pos, 0, .1) for k in range(8)]
        # bass
        if not intro or pos >= 4:
            pat = {'house':[(.5,0),(1.5,0),(2.5,12),(3.5,0)],'afro':[(0,0),(.75,0),(1.5,7),(2.5,0),(3.25,12)],'funk':[(0,0),(.75,12),(1.5,0),(2,0),(2.75,10),(3.5,12)],
                   'wave':[(k/2,0 if k % 4 else 0) for k in range(8)],'chip':[(0,0),(.5,12),(1,0),(1.5,12),(2,0),(2.5,12),(3,7),(3.5,12)],'break':[(0,0),(1.5,0),(2.5,7),(3.5,0)]}[style]
            if quiet: pat = [(0,0)]
            for x, o in pat:
                d = b*(3.6 if quiet else 1.1 if style == 'break' else .48)
                add('bass', note(bm+o, d, 'saw' if style in ('wave','break') else 'square' if style == 'chip' else 'tri', 420 if style != 'funk' else 700, .006, 1.2 if quiet else .3), B+x, .55 if style in ('wave','break','chip') else .85)
                add('bass', note(bm+o, d, 'tri', 200, .006, .5), B+x, .3)
        # harmony
        v = [root+12+(c-12 if c > 12 else c) for c in ch]
        if style in ('wave','break') or quiet or sec == 'c':
            for j, m in enumerate(v): add('music', note(m, b*3.95, 'saw', 900 if not quiet else 1400, .12, 6), B, .085, (-.5,.5,-.2,.2)[j], .4)
        if style in ('house','funk','afro') and not intro:
            for x in {'house':(0,.75,1.5,2.5,3.25),'funk':(.5,1.5,1.75,3.5),'afro':(.5,1.25,2.5,3.25)}[style]:
                for j, m in enumerate(v): add('music', note(m, b*.6, 'saw' if style == 'house' else 'square', 2600 if style == 'house' else 1500, .004, .12), B+x, .1, (-.4,.4,-.1,.15)[j], .25)
        if style in ('wave','chip') and sec in 'abBc':
            n = 8 if fast else 16
            for k in range(n):
                add('music', note(v[[0,1,2,3,2,1,3,2][k % 8]]+12, b*4/n*.95, 'square', 2600, .003, .09), B+k*4/n, .085, -.45 if k % 2 else .45, .3)
        # lead
        if sec in 'bBd' and not (quiet and pos < 2):
            half = bar % 2; c = contour2 if (bar//2) % 2 else contour
            for k, s in enumerate(keep):
                if s//8 != half: continue
                x = (s % 8)/2; m = root+12+deg(int(c[k]) % 8)
                if x in (0,2): m = chordy(m, ch)
                nxt = keep[k+1] if k+1 < len(keep) else 16; d = min((nxt-s)/2, 1.5)*b*.95
                add('music', note(m+(12 if style in ('afro','break','chip') else 0), d, lead[0], lead[1], .006, lead[2]), B+x, .24 if quiet else .3, .08, .45)
                if sec == 'B': add('music', note(m+12, d, 'tri', 5000, .006, lead[2]), B+x, .13, -.3, .4)
    # effects: dotted echo, hall, and ducking under each step
    s = bus['send']; n = at(.75); e = np.zeros_like(s)
    for k, g in enumerate((.42,.2,.09), 1): e[:, n*k:] += s[::(-1)**k, :-n*k]*g
    ir = R.normal(0, 1, (2, int(1.3*SR)))*np.exp(-np.arange(int(1.3*SR))/SR/.32); ir = np.stack([lp(hp(z, 300), 5500) for z in ir]); ir /= np.sqrt((ir**2).sum(1, keepdims=True))
    wet = np.stack([fftconvolve(s[z]+e[z]*.5, ir[z])[:N+SR] for z in (0,1)])*.4
    ph = (np.arange(N+SR)/SR/b) % 1; duck = 1-.5*np.exp(-ph/.16)
    mg = {'house':2.3,'funk':2.1,'afro':1.9}.get(style, 1.55)
    mix = bus['drum']*.85 + (bus['bass']*.48 + (bus['music']+e*.5+wet)*mg)*duck
    y = mix[:, :N]; y = np.stack([hp(z, 28) for z in y]); y /= np.percentile(np.abs(y), 99.7); y = np.tanh(y*1.05); y /= np.abs(y).max()/.93
    f = int(.02*SR); y[:, -f:] *= np.linspace(1, 0, f)
    raw = ['-f','s16le','-ar',str(SR),'-ac','2','-i','-']; pcm = (y.T*32767).astype('<i2').tobytes()
    log = subprocess.run([ff,'-v','info',*raw,'-af','ebur128','-f','null','-'], input=pcm, capture_output=True).stderr.decode()
    gain = -13 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])   # same loudness for every track
    slug = f'{bpm}-{"ab"[i%2]}'
    subprocess.run([ff,'-v','error','-y',*raw,'-af',f'volume={gain}dB','-b:a','80k','-metadata',f'title={title}','-metadata',f'artist=Pacer {bpm}',f'{out}/{slug}.mp3'], input=pcm, check=True)
    return dict(id=slug, bpm=bpm, t=title, dur=round(N/SR, 1), style=style)
if __name__ == '__main__':
    out, ff = sys.argv[1:3]
    with Pool(max(1, min(4, os.cpu_count()))) as p: r = p.map(render, [(i, out, ff) for i, t in enumerate(TRACKS) if int(os.environ.get('FROM', 0)) <= t[0] <= int(os.environ.get('TO', 999))], chunksize=1)
    json.dump(r, open(os.environ.get('LIST', 'tracks.json'), 'w')); print(len(r), 'tracks', sum(x['dur'] for x in r)/60, 'min')
