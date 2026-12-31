"""Pacer tracks inspired by music from around the world. Usage: python3 make_world.py OUTDIR FFMPEG
One beat is one footstep. A phrase is 8 steps cut into 16 slots, so grooves sit at half the step rate, as dancers feel them.
Patterns are strings of 16 slots: a digit is how hard to hit, a dot is a rest."""
import sys, subprocess, json, os, re
import numpy as np
from multiprocessing import Pool
from scipy.signal import fftconvolve
from make_pacers import SR, hz, lp, hp, tone
BPMS = (135, 150, 165, 180, 195, 215, 240, 100, 115)
MIN, MAJ, DOR, MIX, HIJ, JAP = (0,2,3,5,7,8,10), (0,2,4,5,7,9,11), (0,2,3,5,7,9,10), (0,2,4,5,7,9,10), (0,1,4,5,7,8,10), (0,2,3,7,8)
m3, M3 = (0,3,7), (0,4,7)
ALL = '7.5.6.5.7.5.6.5.'
STYLES = {
 'reggae': dict(root=57, scale=MIN, swing=.56, prog=[(0,m3),(0,m3),(5,m3),(0,m3),(8,M3),(10,M3),(0,m3),(0,m3)], drums={'kick':('........9.......',1,0),'rim':('....5...9...5...',.9,.1),'hat':('5.3.6.3.5.3.6.33',.55,.3),'shaker':(ALL,.3,-.4)},
   bass=[(0,0,3),(3,0,1),(4,7,2),(6,12,2),(10,0,2),(12,3,1),(13,5,1),(14,7,2)], comp=('skank','..9...9...9...9.',.5), comp2=('organ','.4.6.4.6.4.6.4.6',.35), lead='melodica', rhythm=['7..6..7.8.......','..7.7..6..8.....'], names=['Kingston Morning','One Drop Road','Blue Mountain','Yard to Yard','Hellshire Sunset','Negril Dash','Champs Day','Veranda','Easy Skanking Lane']),
 'soca': dict(root=60, scale=MAJ, swing=.5, prog=[(0,M3),(5,M3),(7,M3),(0,M3),(9,m3),(5,M3),(7,M3),(7,M3)], drums={'snare':('...7..7....7..77',.6,0),'hat':('.6.6.6.6.6.6.6.6',.6,.3),'cowbell':('8..6..6.8..6..6.',.35,-.4),'shaker':('5454545454545454',.3,.4)},
   bass=[(0,0,2),(3,0,2),(6,7,2),(8,0,2),(11,12,2),(14,7,2)], comp=('brass','7..7..7.........',.4), comp2=('pluck','..5..5....5..5..',.4), lead='pan', rhythm=['8..7..7.8.7.7...','7.7.7..8..7..8..'], names=['Savannah Sun','Road March','Pan Yard','Maracas Bay','Carnival Tuesday','Jump Up','Last Lap','Beach Lime','Doubles and Sun']),
 'afrobeats': dict(root=54, scale=MIN, swing=.53, prog=[(0,m3),(8,M3),(3,M3),(10,M3)], drums={'rim':('8..7..7...7.7...',.7,.2),'shaker':('7455745574557455',.45,-.4),'snare':('......5.......5.',.4,0),'conga':('....6..7....6.57',.45,.45)},
   bass=[(0,0,2),(3,0,2),(6,0,1),(7,7,1),(10,0,2),(12,10,2)], comp=('pluck','7..5.6..7..5.6.5',.5), comp2=('organ','8.......6.......',.35), lead='marimba', rhythm=['7.7..7..8..7....','..7.7.7...8.7...'], names=['Lagos Lights','Palm Wine Mile','Third Mainland','Harmattan','Danfo Dash','Eko Express','Full Throttle','Evening Breeze','Bar Beach Stroll']),
 'samba': dict(root=55, scale=MAJ, swing=.52, prog=[(0,(0,4,7,9)),(9,(0,3,7,10)),(2,(0,3,7,10)),(7,(0,4,7,10))], drums={'surdo':('6...9...6...9..5',1,0),'tamborim':('7.7.77.7.7.7.77.',.5,.45),'shaker':('8446844684468446',.5,-.3),'agogo':('7..5..7.5..7..5.',.3,-.5),'snare':('4354435443544355',.25,.1)},
   bass=[(0,0,3),(3,7,1),(4,7,3),(8,0,3),(11,7,1),(12,7,3)], comp=('cavaco','7.67.76.7.67.7.6',.45), comp2=None, lead='flute', rhythm=['8.7.77..8.7.7...','.7.77.8..7.7.8..'], names=['Ladeira','Copacabana Steps','Bateria','Sunday in Rio','Avenida','Passista','Apoteose','Cafezinho','Calcadao']),
 'salsa': dict(root=57, scale=MIN, swing=.5, prog=[(0,m3),(5,m3),(7,(0,4,7,10)),(0,m3)], drums={'clave':('9..9..9...9.9...',.6,.4),'conga':('4.7.4.994.7.4.99',.6,-.3),'cowbell':('8.5.8.558.5.8.55',.3,.2),'guiro':('8.448.448.448.44',.25,-.5)},
   bass=[(3,7,3),(6,12,2),(11,7,3),(14,12,2)], comp=('montuno','8.66.66.66.66.66',.5), comp2=None, lead='brass', rhythm=['8..8..8...7.8...','..7.7.8.8.......'], names=['Malecon','Son del Paso','Havana Heat','Tumbao Express','Azucar Run','Fuego','Descarga','Plaza Vieja','Paseo']),
 'bhangra': dict(root=50, scale=MIX, swing=.64, prog=[(0,M3),(0,M3),(10,M3),(0,M3),(5,M3),(5,M3),(10,M3),(0,M3)], drums={'dholbass':('9....77.9....77.',1,0),'dholtop':('7676767676767676',.55,.25),'clap':('....7.......7...',.5,0),'chimta':('..6...6...6...6.',.4,-.4)},
   bass=[(0,0,3),(5,0,1),(6,0,2),(8,0,3),(13,0,1),(14,7,2)], comp=('tumbi','8.786.8.8.786.86',.5), comp2=('organ','6.......6.......',.3), lead='harmonium', rhythm=['8.7.7.8.7.7.8...','7.7.8...7.7.8...'], names=['Punjab Sunrise','Dhol Drive','Mustard Fields','Baisakhi','Chaal','Kabaddi','Full Gallop','Chai Stop','Village Lane']),
 'arabic': dict(root=50, scale=HIJ, swing=.5, prog=[(0,M3),(0,M3),(5,m3),(0,M3),(1,M3),(0,M3),(10,m3),(0,M3)], drums={'dum':('9...8...9...8...',1,0),'tek':('.7.7..7..7.7..75',.7,.25),'riq':('6354635463546354',.45,-.35)},
   bass=[(0,0,3),(4,0,2),(6,7,1),(8,0,3),(12,0,2),(14,7,1)], comp=('oud','7..77.7.7..77.75',.5), comp2=('strings','........6..6..6.',.3), lead='strings', rhythm=['8.777.7.8.......','7.7.777.8..7....'], names=['Cedar Road','Cairo Crossing','Desert Lantern','Souk Sprint','Night in Amman','Red Sand','Falcon','Mint Tea','Old Town Walk']),
 'celtic': dict(root=62, scale=DOR, swing=.55, prog=[(0,m3),(10,M3),(0,m3),(10,M3),(3,M3),(10,M3),(0,m3),(0,m3)], drums={'bodhran':('9465846594658466',1,0),'spoons':('..6...6...6...66',.4,.4)},
   bass=[(0,0,4),(4,7,3),(8,0,4),(12,7,3)], comp=('guitar','8.568.568.568.56',.4), comp2=('pipes','7...............',.3), lead='fiddle', rhythm=['8666766686667666','866676668.8.8...'], names=['Cliffs of Clare','Galway Reel','Turf and Rain','The Quick Hare','Ceili Finish','Stag Leap','Wild Atlantic','Harbour Mist','Turf Road']),
 'japan': dict(root=57, scale=JAP, swing=.5, prog=[(0,(0,7)),(0,(0,7)),(8,(0,4,7)),(7,(0,5,7))], drums={'taiko':('9..5..8.9..56.8.',1,0),'taikolow':('9.......7.......',1,-.1),'ka':('..6.66....6.6666',.5,.4),'bell':('7.......5.......',.25,-.4)},
   bass=[(0,0,6),(8,0,4),(12,7,3)], comp=('koto','7.6.7.6676.6.7.6',.5), comp2=None, lead='shakuhachi', rhythm=['8...7...8.7.....','7.7.8.....7.8...'], names=['Lantern Festival','River Drums','Red Gate','Matsuri','Bullet Train','Thunder Drums','Lightning Gate','Tea Garden','Stone Path']),
 'hiphop': dict(root=53, scale=MIN, swing=.6, prog=[(0,(0,3,7,10)),(8,(0,4,7,11)),(5,(0,3,7,10)),(7,(0,3,7,10))], drums={'boom':('9.....78..7.....',1,0),'snare':('....9.......9..3',.95,0),'hat':('7475747574757476',.5,.25)},
   bass=[(0,0,3),(6,0,1),(7,0,2),(10,7,2),(13,10,2)], comp=('keys','8......6..6.....',.55), comp2=None, lead='bellkeys', rhythm=['7..7.7..8.......','..7.7.7...8.7...'], names=['Corner Cypher','Boombox','Brooklyn Steps','Backpack','Five Boroughs','Subway Sprint','Express Track','Front Stoop','Sunday Stroll'])}
T1 = np.arange(SR)/SR
def cutoff(x, n): x = x[:n].copy(); x[-200:] *= np.linspace(1, 0, 200); return x
def drumkit(R):
    N = R.normal(0, 1, SR); sn = lambda f, d: np.sin(2*np.pi*f*T1)*np.exp(-T1/d)
    drop = lambda f, k, tau, d, click=.15: (np.sin(2*np.pi*(f*T1+k*tau*(1-np.exp(-T1/tau))))*np.exp(-T1/d)+hp(N, 1500)*np.exp(-T1/.004)*click)
    hs = lambda f, d: hp(N, f)*np.exp(-T1/d)
    return {k: cutoff(v, int(l*SR)) for k, (v, l) in dict(
     step=(drop(50,140,.026,.08,.3),.28), kick=(drop(46,90,.03,.16,.2),.45), boom=(drop(44,120,.04,.2,.3),.5), surdo=(drop(62,30,.04,.22,.08),.6), taiko=(drop(88,60,.03,.16,.25),.5), taikolow=(drop(56,50,.05,.34,.15),.9),
     dum=(drop(78,50,.03,.15,.12),.45), dholbass=(drop(70,-22,.06,.16,.15),.45), bodhran=(drop(98,25,.03,.09,.12),.3), conga=(drop(205,30,.015,.08,.15),.25),
     dholtop=((sn(430,.018)+hs(2500,.012)*.5)*.6,.1), tek=((sn(560,.022)+sn(1330,.012)*.6+hs(3500,.012)*.5)*.6,.12), ka=((sn(900,.012)+hs(2500,.008)*.5)*.7,.08), tamborim=((sn(760,.016)+hs(3000,.01)*.4)*.7,.08),
     rim=((sn(820,.014)+sn(1210,.009))*.6,.1), clave=((sn(2450,.022)+sn(2470,.018)*.3)*.5,.12), snare=((hs(1500,.06)*.45+sn(190,.05)*.7),.25), clap=(lp(hp(N,900),7000)*(np.exp(-T1/.05)+.6*np.exp(-((T1-.012)/.004)**2))*.45,.25),
     hat=(hs(7000,.018)*.5,.08), shaker=(hp(N,5000)*np.where(T1<.05,np.sin(np.pi*T1/.05),0)*.32,.06), riq=((hs(6000,.03)*.4+sn(5200,.03)*.1),.12), chimta=((hs(6000,.035)*.35+sn(4300,.04)*.15),.15), spoons=((sn(1900,.008)+hs(3000,.006)*.5)*.6,.05),
     guiro=(hp(N,2500)*(np.sin(2*np.pi*75*T1)>0)*np.where(T1<.07,1,0)*.3,.08), cowbell=((np.sign(np.sin(2*np.pi*562*T1))+np.sign(np.sin(2*np.pi*845*T1)))*np.exp(-T1/.05)*.25,.2), agogo=((sn(1180,.09)+sn(2950,.05)*.4)*.4,.3), bell=((sn(1760,.4)+sn(4200,.2)*.4)*.4,.9), crash=(hs(4000,.3)*.35,.95)).items()}
def partials(f, n, amps, ts, vib=0, att=.004, rel=.02):
    t = np.arange(n)/SR; ph = f*t+(vib*np.minimum(1, t/.25)*np.sin(2*np.pi*5.6*t)*f/(2*np.pi*5.6) if vib else 0); x = np.zeros(n)
    for (r, a), tau in zip(amps, ts):
        if f*r < SR*.45: x += a*np.sin(2*np.pi*r*ph)*(np.exp(-t/tau) if tau else 1)
    x *= np.minimum(1, t/att); q = min(n, int(rel*SR)); x[n-q:] *= np.linspace(1, 0, q); return x
def pluck(f, n, bright, decay, nk=14, pos=.18):
    ks = range(1, nk+1); return partials(f, n, [(k*(1+.00012*k*k)**.5, np.sin(np.pi*k*pos)/k**bright) for k in ks], [decay/(1+.35*(k-1)) for k in ks], att=.0015)
def voice(kind, m, d, R):
    """One note of an instrument, d seconds long."""
    f = hz(m); n = max(400, int(d*SR)); tail = int((d+.25)*SR); H = range(1, 13)
    if kind == 'skank': return pluck(f, int(min(d, .11)*SR), .7, .16)*1.1
    if kind == 'pluck': return pluck(f, tail, 1.05, .26)
    if kind == 'cavaco': return pluck(f*2, int(min(d, .16)*SR)+800, .6, .16)
    if kind == 'guitar': return pluck(f, tail, .8, .3)
    if kind == 'tumbi': return pluck(f*2, tail, .25, .13, 16, .08)*.8
    if kind == 'oud': return pluck(f, tail, .75, .28, 14, .12)
    if kind == 'koto': return pluck(f, tail, .6, .45, 14, .09)
    if kind == 'organ': return partials(f, n, [(1,.8),(2,.5),(3,.3),(4,.12)], [0]*4, .003, .006)*.6
    if kind == 'pipes': return partials(f, n, [(k, .5/k**.6) for k in H], [0]*12, .002, .05, .08)*.5
    if kind == 'melodica': return partials(f, n, [(k, (1 if k % 2 else .45)/k**1.1) for k in H], [0]*12, .006, .02, .05)*.6
    if kind == 'harmonium': return partials(f, n, [(k, 1/k**.95) for k in H]+[(1.004,.5),(2.007,.3)], [0]*14, .003, .025, .05)*.45
    if kind == 'pan': return partials(f, tail, [(1,1),(2.003,.7),(3.01,.28),(4.02,.2),(5.9,.06)], [.32,.2,.1,.08,.04], .002, .003, .05)*.75
    if kind == 'marimba': return partials(f, tail, [(1,1),(3.93,.35),(9.6,.1)], [.22,.06,.02], 0, .002, .05)
    if kind == 'flute': return partials(f, n, [(1,1),(2,.28),(3,.12),(4,.04)], [0]*4, .006, .03, .05)*.7+lp(hp(R.normal(0,.03,n),1500),6000)*np.hanning(n)
    if kind == 'shakuhachi': return partials(f, n, [(1,1),(2,.2),(3,.16)], [0]*3, .013, .06, .09)*.8+lp(hp(R.normal(0,.1,n),900),4500)*np.hanning(n)
    if kind == 'fiddle': return partials(f, n, [(k, (1 if k not in (3,5) else 1.4)/k**1.05) for k in H], [0]*12, .005, .018, .03)*.45
    if kind == 'strings': return (partials(f, n, [(k, 1/k) for k in H], [0]*12, .007, .035, .06)+partials(f*1.005, n, [(k, 1/k) for k in H], [0]*12, .006, .05, .06))*.32
    if kind == 'brass': x = tone(m, n/SR, 'saw', 2600); x = np.pad(x, (0, max(0, n-len(x))))[:n]; t = np.arange(n)/SR; x *= np.minimum(1, t/.02)*(.75+.35*np.exp(-t/.08)); q = min(n, 900); x[n-q:] *= np.linspace(1,0,q); return x*.8
    if kind in ('montuno','keys'): return partials(f, tail, [(k*(1+.0004*k*k)**.5, 1/k**(1.05 if kind == 'montuno' else 1.6)) for k in H], [.4/(1+.3*(k-1)) for k in H], 0, .002, .06)*(.8 if kind == 'montuno' else 1.1)
    if kind == 'bellkeys': return partials(f, tail, [(1,1),(2,.25),(4,.2),(7,.07)], [.5,.3,.12,.05], .003, .003, .08)
    raise KeyError(kind)
def render(job):
    style, k, out, ff = job; S = STYLES[style]; bpm = BPMS[k]; title = S['names'][k]; R = np.random.default_rng(700+k*31+sum(map(ord, style)))
    b = 60/bpm; phr = round(195*bpm/60/8/4)*4; N = round(phr*8*b*SR); root = S['root']+int(R.choice([-2,0,1,2])); scale = S['scale']; ns = len(scale); kit = drumkit(R); cache = {}
    bus = {q: np.zeros((2, N+SR)) for q in ('step','drum','bass','comp','lead','send')}
    when = lambda ph, sl: ph*8+(sl//2)+(S['swing'] if sl % 2 else 0)
    def add(where, x, beat, g, pan=0., send=0.):
        s = int(round(beat*b*SR)); e = min(s+len(x), N+SR)
        if s >= N: return
        for ch, a in ((0, np.cos((pan+1)*np.pi/4)*1.41), (1, np.sin((pan+1)*np.pi/4)*1.41)):
            bus[where][ch, s:e] += x[:e-s]*g*a
            if send: bus['send'][ch, s:e] += x[:e-s]*g*a*send
    def v(kind, m, d):
        q = (kind, m, round(d, 2))
        if q not in cache: cache[q] = voice(kind, m, d, R)
        return cache[q]
    deg = lambda d: scale[d % ns]+12*(d//ns)
    # two tunes, each four phrases: statement, answer, statement, ending on the tonic
    def tune():
        out, pos0 = [], int(R.integers(ns-3, ns+2)); cells = []
        for r in S['rhythm']:
            hits = [i for i, c in enumerate(r) if c != '.']; moves = R.choice([-2,-1,-1,1,1,2], len(hits)); cells.append((hits, np.cumsum(moves)-moves[0], [int(r[i]) for i in hits]))
        for n, (cell, shift) in enumerate(((0,0),(1,0),(0,int(R.choice([-1,1,2]))),(1,-1))):
            h, c, vel = cells[cell]; d = np.clip(pos0+shift+c, 1, 2*ns); out.append((h, [int(x) for x in d], vel, n == 3))
        return out
    A, Btune = tune(), tune(); octv = {'celtic':0,'soca':0,'bhangra':12,'arabic':12,'reggae':0,'japan':0}.get(style, 12)
    secs = phr//4; F = ('i'+'aAAbBdAABcBBdAABB'*3)[:secs]; F = F[:-1]+'B'; lift = int(secs*.62)
    for p in range(phr):
        sec = F[p//4]; pos = p % 4; key = root+(2 if p//4 >= lift else 0); cr, ct = S['prog'][p % len(S['prog'])]; quiet = sec == 'd'; intro = sec == 'i'
        for q in range(8): add('step', kit['step'], p*8+q, 1. if q % 2 == 0 else .86)      # one per footstep, always
        if pos == 0 and p and sec in 'aAbBd': add('drum', kit['crash'], p*8, .5, .2, .3)
        for i, (nm, (pat, g, pan)) in enumerate(S['drums'].items()):
            if intro and i > pos or quiet and i % 2 == 0 and pos < 3: continue
            for sl, c in enumerate(pat):
                if c != '.': add('drum', kit[nm], when(p, sl), g*(int(c)/9)**1.3*R.uniform(.9, 1.05), pan, .12)
        if pos == 3 and not intro:      # fill on the style's own drum
            nm = list(S['drums'])[1 if style in ('samba','arabic','bhangra') else 0]; nm = {'reggae':'rim','soca':'snare','hiphop':'snare','salsa':'conga'}.get(style, nm)
            for j, sl in enumerate(range(10, 16)): add('drum', kit[nm], when(p, sl), .3+.09*j, .1, .2)
        if not intro or pos > 1:
            for sl, iv, ln in S['bass'] if not quiet else S['bass'][:1]:
                m = key+cr+iv-24+(12 if key+cr < 58 else 0); m -= 12 if m > 48 else 0; d = b*ln/2*.95*(3 if quiet else 1); n = int(d*SR)
                x = partials(hz(m), n, [(1,1),(2,.45),(3,.2),(4,.08)], [d*1.5,d,d*.6,d*.4], 0, .006, .02); add('bass', x, when(p, sl), .8)
        chord = [key+cr+x for x in ct]; chord = [x-12 if x > root+13 else x for x in chord]
        for w, spec in enumerate((S['comp'], S['comp2'])):
            if not spec or intro and pos < 2 or quiet and w == 0 and pos < 1: continue
            kind, pat, g = spec; hits = [i for i, c in enumerate(pat) if c != '.']
            for j, sl in enumerate(hits):
                nx = hits[j+1] if j+1 < len(hits) else 16; d = (nx-sl)/2*b*.92; a = g*int(pat[sl])/9
                if kind in ('pluck','oud','koto','montuno','tumbi'):     # picked, one or two notes at a time
                    if kind == 'tumbi': ms = [key+12+(0,0,4,2,0,-2)[j % 6]] if cr in (0,) else [key+12+(0,cr % 12 if cr % 12 < 8 else cr-12)[j % 2]]
                    elif kind == 'montuno': z = chord[(0,1,2,1,0,2,1,2,0,1,2)[j % 11] % len(chord)]; ms = [z, z+12]
                    else: ms = [chord[(0,2,1,2,0,1,2,1)[j % 8] % len(chord)]+(12 if j % 4 == 2 else 0)]
                    for z in ms: add('comp', v(kind, z, d), when(p, sl), a, .35 if j % 2 else -.35, .25)
                else:
                    for u, z in enumerate(chord): add('comp', v(kind, z, d), when(p, sl)+(u*.012 if kind in ('guitar','cavaco') else 0), a*.55, (-.4,.35,0,.2)[u % 4], .2)
        if sec in 'AbB' or quiet or sec == 'c' and pos > 1:
            h, ds, vel, end = (Btune if sec in 'bB' and style != 'none' else A)[pos]
            for j, (sl, dg, ve) in enumerate(zip(h, ds, vel)):
                m = key+octv+deg(dg)-(12 if octv+deg(dg) > 24 else 0)
                if sl % 8 == 0: m = min((key+o+cr+x for x in ct for o in (-12,0,12,24)), key=lambda z: (abs(z-m), z))
                if end and j == len(h)-1: m = min((key+o for o in (0,12,24)), key=lambda z: abs(z-m))
                nx = h[j+1] if j+1 < len(h) else 16; d = min((nx-sl)/2, 2.5)*b*.93
                add('lead', v(S['lead'], m, d), when(p, sl), .55*ve/8, .06, .35)
                if sec == 'B': add('lead', v({'celtic':'flute','japan':'koto','hiphop':'keys','salsa':'montuno','arabic':'oud'}.get(style, 'pluck'), m-12 if m-12 > 50 else m, d), when(p, sl), .3*ve/8, -.4, .3)
    send = bus['send']; n = int(round(.75*b*SR*2 if style == 'reggae' else .75*b*SR)); e = np.zeros_like(send)
    for q, g in enumerate((.45,.24,.12) if style == 'reggae' else (.28,.1), 1): e[:, n*q:] += send[::(-1)**q, :-n*q]*g
    ir = R.normal(0, 1, (2, SR))*np.exp(-np.arange(SR)/SR/.26); ir = np.stack([lp(hp(z, 300), 5500) for z in ir]); ir /= np.sqrt((ir**2).sum(1, keepdims=True))
    wet = np.stack([fftconvolve(send[z]+e[z]*.5, ir[z])[:N+SR] for z in (0,1)])*.45
    ph = (np.arange(N+SR)/SR/b) % 1; duck = 1-.32*np.exp(-ph/.12)
    lev = lambda x, r: x*(r/max(1e-6, np.sqrt((x**2).mean())))      # each family sits at a set level, whatever the style
    mix = lev(bus['step'], .115)+lev(bus['drum'], .075)+(lev(bus['bass'], .085)+lev(bus['comp'], .062)+lev(bus['lead'], .085)+lev(e+wet, .03))*duck
    y = np.stack([hp(z, 28) for z in mix[:, :N]]); y /= np.percentile(np.abs(y), 99.8); y = np.tanh(y*1.05); y /= np.abs(y).max()/.93; q = int(.02*SR); y[:, -q:] *= np.linspace(1, 0, q)
    raw = ['-f','s16le','-ar',str(SR),'-ac','2','-i','-']; pcm = (y.T*32767).astype('<i2').tobytes()
    log = subprocess.run([ff,'-v','info',*raw,'-af','ebur128','-f','null','-'], input=pcm, capture_output=True).stderr.decode(); gain = -13.5-float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])
    slug = f'{style}-{bpm}'; subprocess.run([ff,'-v','error','-y',*raw,'-af',f'volume={gain}dB,alimiter=limit={.55 if style == "soca" else .68 if bpm < 130 else .8}:level=false','-b:a','72k','-metadata',f'title={title}','-metadata',f'artist=Pacer {bpm}',f'{out}/{slug}.mp3'], input=pcm, check=True)
    return dict(id=slug, bpm=bpm, t=title, dur=round(N/SR, 1), style=style)
if __name__ == '__main__':
    out, ff = sys.argv[1:3]; only = sys.argv[3:]
    jobs = [(s, k, out, ff) for s in STYLES if not only or s in only for k in range(len(BPMS)) if int(os.environ.get('FROM', 0)) <= BPMS[k] <= int(os.environ.get('TO', 999))]
    with Pool(max(1, min(4, os.cpu_count()))) as p: r = p.map(render, jobs, chunksize=1)
    json.dump(r, open(os.environ.get('LIST', 'world.json'), 'w')); print(len(r), 'tracks', round(sum(x['dur'] for x in r)/60), 'min')
