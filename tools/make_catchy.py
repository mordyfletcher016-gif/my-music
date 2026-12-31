"""Catchy pacer tracks with a disco bass, each built around its own written hook, in nine styles. Usage: python3 make_catchy.py OUTDIR FFMPEG [style ...]
One beat is one footstep. A phrase is 8 steps cut into 16 slots. In a tune, 0-9 and a-c are notes of the scale (7 is the
octave), - holds the note and . is a rest. The hook goes: first line, second line, first line again, last line."""
import sys, subprocess, json, os, re
import numpy as np
from multiprocessing import Pool
from scipy.signal import fftconvolve
from make_pacers import SR, hz, lp, hp, tone
from make_world import voice, partials, drumkit
MIN, MAJ, HIJ, HMIN = (0,2,3,5,7,8,10), (0,2,4,5,7,9,11), (0,1,4,5,7,8,10), (0,2,3,5,7,8,11)
# steps a minute, title, scale, chords, then the tune: first line, second line, last line
SONGS = {
 'party': [
  (100,'Block Party Stroll',MIN,'0526','4-.4 .5-4 -2-. 0-2-','4-.4 .5-4 -7-. 6-4-','5-.5 .4-2 -4-. 0---'),
  (115,'Hands Up High',MAJ,'0453','2.2. 2-4- .2-1 -0..','2.2. 2-4- .5-4 -2..','3.3. 3-2- .1-1 -0..'),
  (135,'Make Some Noise',MIN,'0656','7--7 .6-4 ..4. 6-4.','7--7 .6-9 ..8. 7-6.','4--4 .5-4 ..2. 0---'),
  (150,'Big Grin',MAJ,'5304','4-2. 4-2. 4-5- 4-..','4-2. 4-2. 1-2- 0-..','3-2. 3-2. 1-4- 0---'),
  (165,'Lemonade Rush',MIN,'0526','0.2. 4--4 .5.4 2-4-','0.2. 4--4 .7.6 4-2-','5.4. 2--4 .2.1 0---'),
  (180,'Rocket Shoes',MAJ,'0453','4.4. 2.4. 7--- 4.2.','4.4. 2.4. 8--- 7.4.','5.5. 4.2. 1--- 0---'),
  (195,'Confetti Cannon',MIN,'0656','4--- 2-4- 7--- 6-4-','5--- 4-2- 4--- ....','5--- 4-2- 0--- ....'),
  (215,'Turbo Smile',MAJ,'5304','2-4- 5--- 4-2- 4---','2-4- 7--- 5-4- 2---','2-4- 5--- 2-1- 0---'),
  (240,'Lightspeed Party',MIN,'0526','7--- 6-7- 4--- --2-','5--- 4-5- 2--- --4-','2--- 4-2- 0--- ----')],
 'pop': [
  (100,'Cassette Summer',MAJ,'0354','4-5- 4-2. .2-4 -2..','4-5- 7-4. .4-5 -4..','3-2- 1-2. .1-1 -0..'),
  (115,'Neon Postcard',MIN,'0526','0-4- .4-2 -4-. 2-1.','0-4- .4-6 -4-. 2-4.','5-4- .2-1 -2-. 0---'),
  (135,'Rooftop Radio',MAJ,'5304','7-.7 .7-5 -4-. 5---','7-.7 .7-9 -8-. 7---','5-.5 .4-2 -1-. 0---'),
  (150,'Polaroid Hearts',MAJ,'0453','2--4 .2-- 1--2 .0..','2--4 .7-- 5--4 .2..','3--4 .2-- 1--1 .0--'),
  (165,'Midnight Arcade',MIN,'0656','4.4. 7-4. 6-4- 2---','4.4. 7-9. 8-7- 6---','5.5. 4-2. 4-1- 0---'),
  (180,'Skyline Chase',MIN,'5600','7--- 4-5- 6-5- 4---','7--- 4-5- 9-8- 7---','5--- 4-2- 1-2- 0---'),
  (195,'Electric Weekend',MAJ,'0354','4--- 4-5- 4-2- 0---','4--- 4-5- 7--- 5-4-','3--- 2-1- 0--- ----'),
  (215,'Laser Tag',MIN,'0526','4-2- 4-7- 6--- 4---','4-2- 4-7- 9--- 7---','5-4- 2-1- 0--- ----'),
  (240,'Hyper Heart',MAJ,'0453','7--- 5--- 4-5- 4-2-','7--- 9--- 8--- 7---','5--- 4--- 1--- 0---')],
 'disco': [
  (100,'Velvet Stroll',MIN,'0362','0.2. 3.4- .4.3 2-0.','0.2. 3.4- .6.4 3-4.','5.4. 3.2- .1.1 0---'),
  (115,'Mirror Ball Walk',MIN,'0304','7-.4 .6-4 .3-4 .2..','7-.4 .6-9 .8-7 .6..','4-.3 .2-1 .2-1 .0..'),
  (135,'Platform Soles',MIN,'0362','4.4. .4-6 .4.. 2-4.','4.4. .4-7 .6.. 4-2.','5.5. .4-3 .2.. 0---'),
  (150,'Glitter Lane',MAJ,'0514','4--5 .4-2 .0.2 .4..','4--5 .4-7 .5.4 .2..','3--4 .3-2 .1.1 .0--'),
  (165,'Saturday Sprint',MIN,'0526','7.7. 6.4- ..4. 5.4.','7.7. 6.9- ..8. 7.6.','5.5. 4.2- ..1. 0---'),
  (180,'Boogie Bolt',MAJ,'5304','5-4- 2.4. .2.4 5-..','5-4- 2.4. .7.5 4-..','3-2- 1.2. .1.1 0---'),
  (195,'Strobe Light',MIN,'0656','4-4- 2-4- 6--- 4---','4-4- 2-4- 7--- 6---','5-5- 4-2- 0--- ----'),
  (215,'Roller Rink',MAJ,'0453','2--- 4-2- 5-4- 2---','2--- 4-2- 7--- 5---','3--- 2-1- 0--- ----'),
  (240,'Dancefloor Dash',MIN,'0362','7--- 4--- 6-4- 3-4-','7--- 4--- 9--- 8---','5--- 4-2- 0--- ----')]}
G = (110, 110, 140, 140, 170, 170, 212, 212)      # walk, jog, regular, sprint: two of each
def four(scale, progs, names, tunes): return [(bpm, n, scale, progs[i % len(progs)], *t.split('|')) for i, (bpm, n, t) in enumerate(zip(G, names, tunes, strict=True))]
SONGS['cumbia'] = four(HMIN, ('0440','0404','0340'), ['Rio Magdalena','Patio de Abuela','Barranquilla Bounce','Noche de Sabado','Sombrero','Carnaval Costa','Vuelta Rapida','Candela'], [
 '4.4. 5.4. 2.4. 2-..|4.4. 5.4. 7.6. 4-..|5.5. 4.2. 1.1. 0-..', '0.24 .4-. 5.4. 2-..|0.24 .4-. 7.5. 4-..|3.21 .1-. 2.1. 0-..', '7.77 .4.4 5.4. 2-..|7.77 .8.7 5.4. 4-..|3.33 .2.1 4.1. 0-..', '..4. 4.5. 4.2. 0-2-|..4. 4.5. 7.5. 4---|..5. 5.4. 3.1. 0---',
 '4-2. 4-2. 5.5. 4-..|4-2. 4-2. 3.3. 2-..|3-1. 3-1. 4.1. 0-..', '0.0. 2.2. 4-5- 4-..|0.0. 2.2. 4-7- 5-..|5.5. 4.4. 2-1- 0-..', '7--- 5--- 4-5- 4---|7--- 8--- 7-5- 4---|5--- 4--- 2-1- 0---', '4-4- 5-4- 2--- 4---|4-4- 5-7- 8--- 7---|5-5- 4-2- 1--- 0---'])
SONGS['amapiano'] = four(MIN, ('0356','0526','0563'), ['Soweto Sunset','Log Drum Lounge','Durban Drift','Joburg Nights','Taxi Rank','Shisa','Table Mountain','Sundown Dash'], [
 '4--. 2--. 4.6. 4---|4--. 2--. 0.2. 0---|5--. 4--. 2.1. 0---', '.0.2 .4.. .4.2 .4..|.0.2 .4.. .6.4 .2..|.5.4 .2.. .1.2 .0--', '7..6 ..4. .2.4 ....|7..6 ..4. .7.9 ....|5..4 ..2. .1.0 --..', '2.4. .2.4 ..6. 4-..|2.4. .2.4 ..7. 6-..|2.4. .2.1 ..1. 0-..',
 '4.4. .4.2 .4.. 6-4.|4.4. .4.2 .4.. 7-6.|5.5. .4.2 .1.. 0-..', '0-2. 4-2. 0-2. 4-..|0-2. 4-6. 7-6. 4-..|5-4. 2-4. 2-1. 0-..', '4--- 6--- 7--- 4-2-|4--- 6--- 9--- 7---|5--- 4--- 2--- 0---', '7-6- 4--- 2-4- 6---|7-6- 4--- 7-8- 9---|5-4- 2--- 1-1- 0---'])
SONGS['bollywood'] = four(HMIN, ('0340','0543','0534'), ['Mumbai Monsoon','Marigold','Filmi Fever','Rickshaw Boogie','Bombay Bassline','Silver Anklets','Wedding Rush','Bollywood Bolt'], [
 '4-54 3-2. 3-4- 4-..|4-54 3-2. 1-2- 0-..|3-43 2-1. 6-.. 7---', '0.12 3-2. 1.2. 0-..|0.12 3-4. 5.4. 3-..|5.43 2-1. 2.1. 0-..', '7.7. 8.7. 5.4. 5-4-|7.7. 8.9. 8.7. 5-4-|5.5. 4.3. 2.1. 0---', '4.45 .4.3 2.23 .4..|4.45 .4.7 5.54 .3..|3.34 .3.2 1.12 .0..',
 '0.0. 4.4. 5.4. 3.4.|0.0. 4.4. 7.5. 4-..|3.3. 2.2. 1.2. 0-..', '7.67 8.7. 5-4- ....|7.67 8.9. 8-7- ....|5.45 3.2. 1-0- ....', '4-5- 4-3- 4--- 7---|4-5- 4-3- 2--- 4---|3-4- 3-1- 0--- ----', '7--- 8-7- 5--- 4---|7--- 8-9- 8--- 7---|5--- 3-2- 1--- 0---'])
SONGS['flamenco'] = four(MIN, ('0654','0365','0650'), ['Sevilla Stroll','Orange Blossom','Plaza de Luz','Red Fan','Andalusian Express','Castanet','Tablao','Costa del Dash'], [
 '4.54 2--. 3.43 1--.|2.32 0--. 1.21 .4..|4.54 2--. 1.10 0-..', '7-.6 5-.4 5-6- 4-..|7-.6 5-.4 3-2- 4-..|2-.3 4-.2 1-1- 0-..', '0.2. 4.2. 5.4. 2.1.|0.2. 4.6. 7.6. 5.4.|3.4. 5.4. 2.1. 0-..', '4.44 5.4. 3.33 4.3.|2.22 3.2. 4.6. 7-..|5.55 4.2. 1.12 0-..',
 '7.7. 6.7. 5-4- 5-..|7.7. 6.7. 9-8- 7-..|5.5. 4.5. 2-1- 0-..', '4.2. 4.2. 3.1. 3.1.|2.0. 2.4. 5-4- ....|5.4. 3.2. 1-1- 0-..', '4--- 5-4- 2--- 1---|2--- 3-4- 7--- 6---|5--- 4-2- 1--- 0---', '7-6- 5-4- 5--- 4---|7-8- 9-8- 7--- 6---|5-4- 2-1- 0--- ----'])
SONGS['balkan'] = four(HIJ, ('0103','0310','0061'), ['Danube Walk','Plum Orchard','Brass Wagon','Village Wedding','Sarajevo Swing','Copper Trumpet','Mountain Kolo','Runaway Tuba'], [
 '4.5. 4.2. 1.2. 0-..|4.5. 4.5. 7.5. 4-..|3.2. 1.2. 1.1. 0-..', '0.12 .2.1 2.3. 4-..|0.12 .2.4 5.4. 2-..|3.21 .1.2 1.0. 0-..', '7.7. 8.7. 5.4. 2.4.|7.7. 8.9. 8.7. 5-..|4.4. 3.2. 1.2. 0-..', '4.45 4.2. 1.12 0.2.|4.45 7.5. 4.45 4-..|5.43 2.1. 0.10 0-..',
 '2.2. 3.4. 5.4. 2-..|2.2. 3.4. 7.8. 7-..|5.4. 3.2. 1.1. 0-..', '7-5. 4-2. 4.5. 4-..|7-5. 4-5. 7.8. 7-..|5-4. 2-1. 2.1. 0-..', '4-5- 7-5- 4--- 2---|4-5- 7-8- 9--- 7---|5-4- 2-1- 0--- ----', '0-0- 2-1- 0--- 4---|5-5- 4-2- 4--- ....|5-4- 2-1- 0--- ----'])
SONGS['highlife'] = four(MAJ, ('0340','0354','0534'), ['Accra Morning','Palm Shade','Cape Coast','Sunday Kente','Kumasi Groove','Golden Trumpet','Black Star Sprint','Volta Rush'], [
 '4.2. 4.5. 4-.2 .0..|4.2. 4.5. 7-.5 .4..|5.4. 2.1. 2-.1 .0..', '2.34 .4.2 .3.1 2-..|2.34 .4.7 .5.4 2-..|3.21 .1.3 .2.1 0-..', '7.5. 4.5. 7.5. 4-..|7.5. 4.5. 2.4. 2-..|3.4. 5.3. 1.2. 0-..', '4-.4 5.4. 2-.2 4-..|4-.4 5.7. 9-.7 5-..|5-.5 4.2. 1-.1 0-..',
 '0.2. 4.4. .5.4 2-..|0.2. 4.4. .7.5 4-..|3.5. 4.2. .1.1 0-..', '4.4. 5-4. 2.2. 4-..|4.4. 5-7. 9.8. 7-..|5.5. 4-2. 1.1. 0-..', '4--- 2-4- 5--- 4---|4--- 5-7- 9--- 7---|5--- 4-2- 1--- 0---', '7-7- 5--- 4-5- 2---|7-7- 9--- 8-7- 5---|5-5- 4--- 2-1- 0---'])
# other chords for verses and solos, so the harmony moves on
ALT = {MIN:('0352','5630','3605','0563'), MAJ:('5340','1405','3405','0514'), HIJ:('0101','3010','0310','3301'), HMIN:('3040','0304','5340','0540')}
# bass: R root, O octave, F fifth, T third, S sixth, N a step into the next chord
BASS = {'pump':'RORORORORORORORO', 'funk':'R.RO.ROOR.RO.RFN', 'push':'R..OR.FOR..OR.FN', 'gallop':'RRO.RRO.FFO.RRON', 'walk':'R.T.F.S.O.S.F.N.', 'off':'.R.R.R.R.R.R.RFN', 'eight':'RRRRRRRORRRRRRFN', 'log':'R..R..O.F..R.OFN', 'tumbao':'R..F..O.R..F.OFN'}
# drums: hits out of 9 in 16 slots, volume, left or right. comp: instrument and rhythm. Leads take turns
STYLE = {
 'party': dict(root=(57,59,55), lead=('super','synth','brass'), double='pluck', riff=('pluck','marimba','synth'), soft='keys', comp=(('montuno','7..7..7...7..7..'),('organ','..7...7...7...7.'),('keys','7.7..7..7.7..7..')), bass=('off','pump','gallop'), clap='clap', perc={'cowbell':('8..6..6.8.6.6...',.3,-.4),'conga':('...5..7....5..76',.35,.4)}),
 'pop': dict(root=(60,57,62), lead=('synth','super','bellkeys'), double='bellkeys', riff=('marimba','synth','pluck'), soft='bellkeys', comp=(('keys','7.....7...7.....'),('pluck','7.6.7.6.7.6.7.66'),('organ','..7.7...7..7.7..')), bass=('eight','push','pump'), clap='snare', perc={'clap':('....7.......7.7.',.4,.2),'tamborim':('7..7..7...7.7...',.25,-.4)}),
 'disco': dict(root=(57,55,60), lead=('strings','brass','flute'), double='brass', riff=('guitar','flute','keys'), soft='keys', comp=(('skank','..7.7..7..7.7.77'),('organ','7..7....7..7..7.'),('keys','..7...7..7...7..')), bass=('pump','funk','push'), clap='clap', perc={'conga':('4.5.4.774.5.4.77',.4,.4),'tamborim':('7.7.77.7.7.7.77.',.22,-.4)}),
 'cumbia': dict(root=(57,59,55), lead=('harmonium','flute','brass'), double='melodica', riff=('melodica','marimba','guitar'), soft='marimba', comp=(('skank','..9...9...9...9.'),('montuno','..77..77..77..77'),('organ','..7.7...7..7.7..')), bass=('tumbao','pump','funk'), clap='clap', perc={'guiro':('8.668.668.668.66',.4,-.4),'cowbell':('8...6...8...6...',.3,.35),'conga':('..5...77..5...77',.45,.3)}),
 'amapiano': dict(root=(54,57,52), lead=('keys','flute','bellkeys'), double='marimba', riff=('marimba','pluck','flute'), soft='keys', comp=(('organ','7.....7..7......'),('keys','..7..7....7..7..'),('pluck','7..7..7.7..7..7.')), bass=('log','push','pump'), clap='rim', perc={'shaker':('8567856785678567',.55,-.35),'conga':('....6..7..6..7.6',.4,.4),'rim':('7..7..7...7.7...',.35,.2)}),
 'bollywood': dict(root=(57,55,59), lead=('strings','flute','harmonium'), double='oud', riff=('oud','flute','pluck'), soft='flute', comp=(('strings','7..7..7.7.......'),('tumbi','7.7.77.77.7.77.7'),('skank','..7.7..7..7.7.77')), bass=('pump','gallop','walk'), clap='clap', perc={'dholtop':('7676767676767676',.4,.3),'dholbass':('9....7..9..7..7.',.5,0),'chimta':('..6...6...6...66',.35,-.4)}),
 'flamenco': dict(root=(57,59,60), lead=('guitar','strings','flute'), double='oud', riff=('oud','guitar','flute'), soft='guitar', comp=(('guitar','7..7.77.7..7.77.'),('guitar','7.777.7.7.777.77'),('skank','..7.7..7..7.7.77')), bass=('pump','walk','push'), clap='clap', perc={'clap':('..7..7..7.7.7...',.4,-.35),'spoons':('7.777.7.7.777.77',.45,.4),'rim':('7...7...7...7.77',.3,.1)}),
 'balkan': dict(root=(55,57,53), lead=('brass','fiddle','flute'), double='brass', riff=('fiddle','harmonium','brass'), soft='fiddle', comp=(('brass','..7...7...7...7.'),('harmonium','..7.7...7..7.7..'),('skank','..9...9...9...9.')), bass=('pump','walk','tumbao'), clap='snare', perc={'tek':('7..7..7.7..7..77',.45,.35),'dum':('9.....8.9..8....',.5,0),'riq':('6464646464646464',.35,-.4)}),
 'highlife': dict(root=(60,57,62), lead=('guitar','brass','flute'), double='marimba', riff=('guitar','marimba','pluck'), soft='marimba', comp=(('cavaco','7.67.76.7.67.7.6'),('brass','7..7......7.7...'),('guitar','..7.7..7..7.7..7')), bass=('push','pump','walk'), clap='rim', perc={'agogo':('7..7..7..7.7....',.35,-.45),'shaker':('7455745574557455',.45,.35),'conga':('..5..77...5..776',.45,.3)})}
CELLS = ('7.7..7..7.7.....','..7.7.7...7.7...','7..7..7.7-......','7-7.7.7.7-......','.7.7..7..7.7-...','7.77.7..7.7.....','7...7.7.7.77.7..')
FASTCELLS = ('7---7-7-7---....','7-7-7---7-7-7---','7---7---7-7-7---','....7-7-7---7---')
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
def tune(R, prog, fast, low, high):
    """A new four-line tune over some chords: the second line answers the rhythm of the first, the third climbs, the last comes home."""
    cells = FASTCELLS if fast else CELLS; a, c = R.choice(len(cells), 2, replace=False); out = []; d = int(R.integers(low, low+4))
    for n, cell in enumerate((a, a, c, a)):
        hits = [(i, l) for i, l, _ in notes(cells[cell])]; goal = (low+3, low+4, high, 7 if high > 8 else 0)[n]; line = []
        for q, (sl, ln) in enumerate(hits):
            ch = int(prog[n % 4]) if fast else int(prog[(n*2+sl//8) % 4]); tones = [ch+x+o for x in (0,2,4) for o in (-7,0,7,14)]
            step = int(R.choice([-1,1,1,2] if d < goal else [-2,-1,-1,1])); d = min(high, max(low, d+step))
            if sl % 4 == 0 or ln > 1 or q == len(hits)-1: d = min((z for z in tones if low <= z <= high), key=lambda z: (abs(z-d), z))
            if n == 3 and q == len(hits)-1: d = min((0, 7, 14), key=lambda z: abs(z-d)); ln = min(4, 16-sl)
            line.append((sl, ln, d))
        out.append(line)
    return out
def dress(R, line, fast):
    """The hook again, with a few extra notes, so it is not a copy."""
    out = []
    for sl, ln, d in line:
        if ln >= (4 if fast else 2) and R.random() < .5: h = ln//2; out += [(sl, h, d), (sl+h, ln-h, max(0, d+int(R.choice([-1, 1]))))]
        else: out.append((sl, ln, d))
    return out
def render(job):
    style, k, out, ff = job; bpm, title, scale, prog, *lines = SONGS[style][k]; S = STYLE[style]; R = np.random.default_rng(9000+k*17+sum(map(ord, style)))
    b = 60/bpm; root = S['root'][k % 3]; kit = drumkit(R); fast = bpm > 188; secs = max(10, round(200*bpm/60/32)); phr = secs*4; N = round(phr*8*b*SR); cache = {}
    first, second, final = map(notes, lines[:3]); hook = [first, second, first, final]; rot = lambda a, i: a[(i+k) % len(a)]
    # i intro, H hook, V verse, S solo, B bass and drums, K quiet, P lift. The hook comes back only now and then, never the same way twice
    F = ['i']+list('HVSHBVKPHSBVHKSPHBSVHBS')[:secs-3]+['P','H']
    if F[-3] == 'P': F[-3] = 'S'
    alts = [z for z in ALT[scale] if z != prog]; alts = [alts[i] for i in R.permutation(len(alts))]; made = {}; seen = {}
    plan = []
    for sec in F:
        n = seen.get(sec, 0); seen[sec] = n+1; pr = prog if sec in 'iHPK' else alts[(n+(sec == 'S')+2*(sec == 'B')) % len(alts)]
        t = None
        if sec == 'V': t = tune(R, pr, fast, 0, 7) if n % 2 == 0 or 'V' not in made else made['V'][:2]+tune(R, pr, fast, 0, 7)[2:]; made['V'] = t
        elif sec == 'S': t = tune(R, pr, fast, 4, 14)
        elif sec == 'H': t = hook if n == 0 or n == F.count('H')-1 else [first, dress(R, second, fast), dress(R, first, fast), final]
        elif sec == 'K': t = hook if n == 0 else tune(R, pr, fast, 2, 9)
        plan.append((sec, n, pr, t))
    bus = {q: np.zeros((2, N+SR)) for q in ('step','drum','bass','comp','pad','lead','send')}; deg = lambda d: scale[d % 7]+12*(d//7)
    def add(where, x, beat, g, pan=0., send=0.):
        s = int(round(beat*b*SR)); e = min(s+len(x), N+SR)
        if s >= N: return
        for ch, a in ((0, np.cos((pan+1)*np.pi/4)*1.41), (1, np.sin((pan+1)*np.pi/4)*1.41)):
            bus[where][ch, s:e] += x[:e-s]*g*a
            if send: bus['send'][ch, s:e] += x[:e-s]*g*a*send
    def v(kind, m, d):
        q = (kind, m, round(d, 2))
        if q not in cache: cache[q] = supersaw(m, d, 3600) if kind == 'super' else supersaw(m, d, 1300) if kind == 'pad' else synth(m, d) if kind == 'synth' else voice(kind, m, d, R)
        return cache[q]
    chord_at = lambda pr, p, sl: int(pr[p % 4]) if fast else int(pr[(p*2+sl//8) % 4])
    def fit(c, d, long):       # a long note that rubs against the chord moves to the nearest chord note
        pcs = [deg(c+x) % 12 for x in (0,2,4)]; pc = deg(d) % 12
        if not long or pc in pcs or not any((pc-z) % 12 in (1,11) for z in pcs): return d
        return min((z for z in (d-1, d+1) if z >= 0), key=lambda z: (deg(z) % 12 not in pcs, -z))
    def play(line, p, pr, kind, g, up=0, pan=0., send=.3, third=False):
        for sl, ln, d in line:
            c = chord_at(pr, p, sl); d = fit(c, d, ln > 2); m = key+up+deg(d)
            while m > 88: m -= 12
            if third: m = max(z for z in (key+up+deg(c+x)+o for x in (0,2,4) for o in (-36,-24,-12,0,12)) if z < m-2)
            add('lead', v(kind, m, max(.09, ln/2*b*.94)), p*8+sl/2, g*(1 if sl % 4 == 0 else .9)*R.uniform(.92, 1.05), pan, send)
    names = list(S['perc'])
    for p in range(phr):
        s = p//4; (sec, nth, pr, line), pos = plan[s], p % 4; key = root+(2 if s >= secs-2 else 0); lift, big, soft, intro, brk = (sec == z for z in 'PHKiB'); last = s == secs-1
        for q in range(8): add('step', kit['step'], p*8+q, .8 if soft else 1. if q % 2 == 0 else .93)     # one per footstep, always
        if pos == 0 and p and sec in 'HSK': add('drum', kit['crash'], p*8, .8 if big else .45, .15, .3)
        # drums: the beat, plus the style's own percussion, which changes from section to section
        back = (2,6) if fast else (1,3,5,7)
        if not soft and not (intro and pos < 2) and not (brk and pos == 0):
            for q in back: add('drum', kit[S['clap']], p*8+q, .9 if big else .65, 0, .15); big and add('drum', kit['snare' if S['clap'] != 'snare' else 'clap'], p*8+q, .35, 0, .1)
        for sl in range(16):
            if sl % 2 and not soft and not (sec == 'V' and nth % 2): add('drum', kit['chimta' if nth % 2 == 0 else 'hat'], p*8+sl/2, .7 if big else .45, .2)
            if sec in 'HS' and (not fast or sl % 2 == 0): add('drum', kit['shaker'], p*8+sl/2, (.5,.75,.6,.75)[sl % 4], -.35)
        for i, nm in enumerate(names):
            if intro and i > pos-1 or soft and (i != nth % len(names) or pos < 2) or sec == 'V' and i == nth % len(names) or lift and i: continue
            pat, g, pan = S['perc'][nm]
            if (nth+pos) % 4 == 3: pat = pat[8:]+pat[:8]          # turned round now and then
            for sl, c in enumerate(pat):
                if c != '.' and not (fast and sl % 2 and int(c) < 7): add('drum', kit[nm], p*8+sl/2, g*(1.7 if brk else 1)*(int(c)/9)**1.3*R.uniform(.85, 1.08), pan, .12)
        if pos == 3 and sec in 'HVSB':      # a different fill each time
            nm = (names+['snare'])[int(R.integers(len(names)+1))]; hits = sorted(R.choice(np.arange(9, 16), 5, replace=False))
            for j, sl in enumerate(hits): add('drum', kit[nm], p*8+sl/2, .45+.09*j, .1, .2)
        if lift:
            n = 16 if pos < 2 or fast else 32
            for j in range(0, n, 2 if pos < 2 else 1): add('drum', kit['snare'], p*8+j*8/n, .1+.13*(pos+j/n), 0, .15)
            if pos == 0: n = int(32*b*SR); t = np.arange(n)/n; w = R.normal(0, 1, n); add('pad', (hp(w, 5000)*t**2+hp(lp(w, 3000), 900)*t**3*.6)*np.minimum(1, (1-t)*200)*.12, p*8, 1, 0, .2)
        # disco bass: a different line for each part, walking into the next chord
        if not intro or pos > 1:
            mode = 'walk' if soft else rot(S['bass'], 0 if big else 1 if sec == 'V' else 2 if sec == 'S' else nth)
            if brk: mode = ('funk','funk','gallop','push')[(pos+nth) % 4]
            for sl, c in enumerate(BASS[mode]):
                if c == '.' or lift and sl % 4 or soft and sl % 4: continue
                here = chord_at(pr, p, sl); nxt = chord_at(pr, p+(sl >= 8), 0 if sl >= 8 else 8) if s == (p+1)//4 or sl < 8 else int(plan[min(s+1, secs-1)][2][0])
                c = c if not (lift or c == 'N' and nxt == here) else 'R' if lift else 'F'
                m = key+(deg(nxt+(1 if nxt < here else 6))-(0 if nxt < here else 12) if c == 'N' else deg(here+{'R':0,'O':7,'F':4,'T':2,'S':5}[c]))-24
                base = key+deg(here)-24; m += 12 if base < 33 else 0; m -= 12 if base > 43 else 0
                d = b*(1.7 if soft or lift else .8 if mode == 'walk' else .42); n = int(d*SR); x = partials(hz(m), n, [(1,1),(2,.6),(3,.36),(4,.24),(5,.15),(6,.1)], [d*2,d*1.2,d*.8,d*.6,d*.4,d*.3], 0, .004, .012)
                add('bass', x, p*8+sl/2, (1. if c in 'RO' else .85)*(1.15 if brk else 1))
        # chords
        kind, pat = rot(S['comp'], 0 if big else 1 if sec in 'VK' else 2)
        if not (soft and pos < 2 or intro and pos < 1 or lift or brk and pos < 2):
            hits = [i for i, c in enumerate(pat) if c != '.']
            for j, sl in enumerate(hits):
                c = chord_at(pr, p, sl); d = ((hits+[16])[j+1]-sl)/2*b*.8; pick = kind in ('pluck','tumbi','montuno')
                for u, x in enumerate((((0,2,4,7,4,2)[j % 6],) if pick else (0,2,4))):
                    m = key+deg(c+x); m -= 12 if m > key+14 else 0; add('comp', v(kind, m+(12 if kind == 'skank' or pick and key < 57 else 0), max(.08, min(d, .5))), p*8+sl/2+(u*.02 if kind in ('guitar','cavaco') else 0), (.9 if pick else .5)*int(pat[sl])/7, (-.4,.4,0)[u] if not pick else (-.35,.35)[j % 2], .2)
        if not brk or pos > 1:
            for half in ((0,) if fast else (0,8)):
                for u, x in enumerate((0,2,4)): m = key+deg(chord_at(pr, p, half)+x); m -= 12 if m > key+9 else 0; add('pad', v('pad' if style in ('party','pop','amapiano') else 'strings', m, b*(7.9 if fast else 3.95)), p*8+half/2, .5 if big else .7 if soft or lift else .35, (-.5,.5,0)[u], .3)
        # the tune: another instrument takes over each time round
        LEAD = S['lead'][nth % 3] if not last else S['lead'][0]
        if big:
            play(line[pos], p, pr, LEAD, .55, 12); play(line[pos], p, pr, S['double'], .28, 0, -.3)
            if nth % 2: play(line[pos], p, pr, LEAD, .24, 12, .35, third=True)
            if last: play(line[pos], p, pr, 'bellkeys', .2, 24, .3); play(line[pos], p, pr, S['lead'][1], .25, 12, -.2)
        elif sec == 'V': play(line[pos], p, pr, S['riff'][nth % 3], .6, 12 if key < 58 else 0, .1)
        elif sec == 'S': play(line[pos], p, pr, S['lead'][(nth+1) % 3], .6, 0 if key > 56 else 12, -.1, .4); pos % 2 and play([n for n in first if n[0] > 7], p, pr, S['riff'][(nth+1) % 3], .2, 12, .45)
        elif soft: play(line[pos], p, pr, S['soft'], .7, 12, 0, .45)
        elif intro: pos > 0 and play(hook[pos], p, pr, S['riff'][2], .4+.05*pos, 12, 0, .4)
        elif brk: pos > 1 and play([n for n in (second if pos == 3 else first) if n[0] < 6], p, pr, S['riff'][nth % 3], .45, 12, .2, .4)
        elif lift: play([(sl % 8+o, ln, min(12, d+pos)) for o in (0,8) for sl, ln, d in first if sl < 8 and sl+ln <= 8], p, pr, S['riff'][nth % 3], .35+.07*pos, 12, 0, .4)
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
    slug = f'{style}-{bpm}'+('ab'[k % 2] if len(SONGS[style]) == 8 else '');
    limit = .7
    for _ in range(5):      # tighter until the finished file has no overs
        subprocess.run([ff,'-v','error','-y',*raw,'-af',f'volume={gain}dB,alimiter=limit={limit}:level=false','-b:a','72k','-metadata',f'title={title}','-metadata',f'artist=Pacer {bpm}',f'{out}/{slug}.mp3'], input=pcm, check=True)
        if float(re.findall(r'Peak:\s+(-?[\d.]+)', subprocess.run([ff,'-i',f'{out}/{slug}.mp3','-af','ebur128=peak=true','-f','null','-'], capture_output=True, text=True).stderr)[-1]) < -.4: break
        limit *= .88
    return dict(id=slug, bpm=bpm, t=title, dur=round(N/SR, 1), v=style, form=''.join(F), tunes=len({str(l) for z in plan if z[3] for l in z[3]}))
if __name__ == '__main__':
    out, ff = sys.argv[1:3]; only = sys.argv[3:]; jobs = [(s, k, out, ff) for s in SONGS if not only or s in only for k in range(len(SONGS[s]))]
    with Pool(max(1, min(4, os.cpu_count()))) as p: r = p.map(render, jobs, chunksize=1)
    json.dump(r, open(os.environ.get('LIST', 'catchy.json'), 'w')); print(len(r), 'tracks', round(sum(x['dur'] for x in r)/60), 'min')
