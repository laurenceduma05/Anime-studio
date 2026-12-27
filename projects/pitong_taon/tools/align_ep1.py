#!/usr/bin/env python3
"""Align PITONG TAON Ep1 script (18 paragraphs) to whisper word times + silencedetect pauses.
Whisper base timestamps drift (esp. early). We anchor phrase starts/ends to real speech onsets/offsets
(from ffmpeg silencedetect) and piecewise-linearly warp whisper time -> actual time.
Outputs legacy/ep1/timing.json (copy to project timing.json after re-aligning)."""
import json, re, sys, difflib, bisect
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
EP = BASE / 'legacy' / 'ep1'
AW = BASE / 'audio' / 'work'
layout = json.loads((AW / 'audio_layout.json').read_text(encoding='utf-8'))
parts = layout['parts']
total = layout['total']
wsj = json.loads(Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ep1_dtw.json').read_text(encoding='utf-8'))

# ---- speech spans from silencedetect ----
rawsil = []
for line in (AW / 'silences.txt').read_text().splitlines():
    m = re.match(r'silence_(start|end): ([\d.]+)', line.strip())
    if m:
        rawsil.append((m.group(1), float(m.group(2))))
sil = []
cur = None
for kind, v in rawsil:
    if kind == 'start':
        cur = v
    elif kind == 'end' and cur is not None:
        sil.append((cur, v)); cur = None
if cur is not None:
    sil.append((cur, total))
speech = []
prev = 0.0
for a, b in sil:
    if a - prev > 0.05:
        speech.append((prev, a))
    prev = b
if total - prev > 0.05:
    speech.append((prev, total))
onsets = [s[0] for s in speech]
offsets = [s[1] for s in speech]

src_files = [BASE / 'audio' / 'parts' / ('ep1_part_%02d.txt' % i) for i in range(1, 9)] + [BASE / 'audio' / 'parts' / 'ep1_part_09_SHORT.txt']
paras_txt = []
for f in src_files:
    t = f.read_text(encoding='utf-8-sig')
    for blk in re.split(r'\n\s*\n', t.strip()):
        blk = blk.strip()
        if blk:
            paras_txt.append(blk)
assert len(paras_txt) == 18, len(paras_txt)

SPEAKERS = {
    1: ['Mia', 'Eli'], 3: ['Mia', 'Eli', 'Mia', 'Mia'], 4: ['Eli', 'Mia', 'Eli'],
    6: ['Eli', 'Mia', 'Mia'], 7: ['Eli'], 8: ['Mia'], 9: ['Doc', 'Mia'],
    10: ['Eli', 'Mia', 'Eli'], 11: ['Mia'], 12: ['Mia', 'Eli', 'Mia', 'Eli'],
    13: ['Mia'], 14: ['Mia', 'Eli', 'Mia', 'Eli', 'Mia'], 15: ['Eli'], 16: ['Mia'],
}

def norm(w): return re.sub(r'[^a-z0-9]', '', w.lower())

def parse_para(txt, pi):
    clean = re.sub(r'\[[^\]]+\]', ' ', txt); clean = re.sub(r'\s+', ' ', clean).strip()
    tokens = clean.split(' ')
    words, quotes, cur_q, in_q, q_idx = [], [], None, False, -1
    speakers = SPEAKERS.get(pi, [])
    for tok in tokens:
        if not tok:
            continue
        if tok.startswith('"') and not in_q:
            in_q = True; q_idx += 1
            cur_q = {'start': len(words), 'end': len(words), 'text': ''}
        t = tok.strip('"')
        if t:
            words.append({'w': t, 'n': norm(t)})
            if in_q:
                cur_q['end'] = len(words)
                cur_q['text'] = (cur_q['text'] + ' ' + t).strip()
        if in_q and tok.endswith('"'):
            cur_q['end'] = len(words)
            cur_q['speaker'] = speakers[q_idx] if q_idx < len(speakers) else 'Eli'
            cur_q['qi'] = q_idx
            quotes.append(cur_q); cur_q = None; in_q = False
    return {'clean': clean, 'words': words, 'quotes': quotes}

# ---- whisper tokens -> words ----
wtoks = []
for seg in wsj.get('transcription', []):
    for tk in seg.get('tokens', []):
        txt = tk.get('text', '')
        if '[_' in txt:
            continue
        off = tk.get('offsets') or {}
        if 'from' not in off:
            continue
        wtoks.append({'t': txt, 'from': off['from'] / 1000.0, 'to': off['to'] / 1000.0})
wwords = []
for tk in wtoks:
    if tk['t'].startswith(' ') or not wwords:
        wwords.append({'raw': tk['t'].strip(), 'from': tk['from'], 'to': tk['to']})
    else:
        wwords[-1]['raw'] += tk['t']; wwords[-1]['to'] = tk['to']
for w in wwords:
    w['n'] = norm(w['raw'])

# ---- flatten script ----
script, paras_meta = [], []
for pi, txt in enumerate(paras_txt):
    info = parse_para(txt, pi)
    part = pi // 2
    pst, pen = parts[part]['start'], parts[part]['end']
    paras_meta.append({'i': pi, 'part': part, 'part_start': pst, 'part_end': pen, 'clean': info['clean'], 'words': info['words'], 'quotes': info['quotes']})
    for wi, w in enumerate(info['words']):
        script.append({'pi': pi, 'wi': wi, 'n': w['n'], 'w': w['w']})

sn = [s['n'] for s in script]; wn = [w['n'] for w in wwords]
sm = difflib.SequenceMatcher(a=sn, b=wn, autojunk=False)
anchors = {}
for a, b, size in sm.get_matching_blocks():
    for k in range(size):
        anchors[a + k] = (wwords[b + k]['from'], wwords[b + k]['to'])
print(f'script tokens {len(script)}, whisper words {len(wwords)}, matched {len(anchors)} = {100.0*len(anchors)/len(script):.1f}%')

# ---- raw whisper times per word (clamped to part window, unanchored runs interpolated) ----
times = [None] * len(script)
idx = 0
RATE = 0.30
for pi, pm in enumerate(paras_meta):
    wlen = len(pm['words']); pst, pen = pm['part_start'], pm['part_end']
    ai = [wi for wi in range(wlen) if (idx + wi) in anchors]
    assert ai, f'paragraph {pi+1} has no anchors'
    for wi in ai:
        t0, t1 = anchors[idx + wi]
        if t1 <= t0: t1 = t0 + 0.04
        times[idx + wi] = [t0, t1]  # keep raw whisper times (warp maps them to real speech time)
    f0 = ai[0]
    if f0 > 0:
        run = list(range(0, f0))
        a = max(pst + 0.05, times[idx + f0][0] - RATE * len(run)); b = times[idx + f0][0]
        tot = sum(len(pm['words'][k]['w']) + 1 for k in run) or 1
        cur = a
        for k in run:
            d = (b - a) * (len(pm['words'][k]['w']) + 1) / tot
            times[idx + k] = [cur, cur + d]; cur += d
    l0 = ai[-1]
    if l0 < wlen - 1:
        run = list(range(l0 + 1, wlen))
        a = times[idx + l0][1]; b = min(pen - 0.05, a + RATE * len(run))
        if b <= a: b = min(pen, a + 0.2)
        tot = sum(len(pm['words'][k]['w']) + 1 for k in run) or 1
        cur = a
        for k in run:
            d = (b - a) * (len(pm['words'][k]['w']) + 1) / tot
            times[idx + k] = [cur, cur + d]; cur += d
    for j in range(len(ai) - 1):
        a_i, b_i = ai[j], ai[j + 1]
        if b_i - a_i <= 1:
            continue
        run = list(range(a_i + 1, b_i))
        a = times[idx + a_i][1]; b = times[idx + b_i][0]
        if b <= a: b = a + 0.12 * len(run)
        tot = sum(len(pm['words'][k]['w']) + 1 for k in run) or 1
        cur = a
        for k in run:
            d = (b - a) * (len(pm['words'][k]['w']) + 1) / tot
            times[idx + k] = [cur, cur + d]; cur += d
    for wi in range(1, wlen):
        if times[idx + wi][0] < times[idx + wi - 1][0]: times[idx + wi][0] = times[idx + wi - 1][0]
        if times[idx + wi][1] <= times[idx + wi][0]: times[idx + wi][1] = times[idx + wi][0] + 0.04
    idx += wlen

# per paragraph raw word lists
raw_paras = []
idx = 0
for pi, pm in enumerate(paras_meta):
    wlen = len(pm['words'])
    wts = [{'w': pm['words'][wi]['w'], 't0': times[idx + wi][0], 't1': times[idx + wi][1]} for wi in range(wlen)]
    raw_paras.append({'i': pi, 'part': pm['part'], 'part_start': pm['part_start'], 'part_end': pm['part_end'],
                      'words': wts, 'quotes': pm['quotes']})
    idx += wlen

# ---- phrase break positions (word indices where a new phrase starts) ----
def is_sent(w): return bool(re.search(r'[.?!]"?$', w))
def is_clause(w): return bool(re.search(r'[,;:]"?$', w))
def pb_flags(words):
    flags = [True]
    for i in range(1, len(words)):
        prev = words[i - 1]['w']
        flags.append(bool(is_sent(prev) or is_clause(prev)))
    return flags

# ---- anchors raw -> actual ----
def nearest(vals, t, lo, hi, maxd):
    k = bisect.bisect_left(vals, max(lo, t - maxd))
    best = None
    while k < len(vals) and vals[k] <= hi and vals[k] <= t + maxd:
        d = abs(vals[k] - t)
        if best is None or d < best[1]:
            best = (vals[k], d)
        k += 1
    return best[0] if best else None

A = []  # (raw, actual)
for rp in raw_paras:
    ws = rp['words']; flags = pb_flags(ws)
    pst, pen = rp['part_start'], rp['part_end']
    lo = pst - 0.05
    # first word of paragraph -> its actual onset
    first_raw = ws[0]['t0']
    if first_raw < pst:
        # whisper's first segment starts at 0.0 even though speech starts later: anchor raw 0.0
        o = nearest(onsets, pst + 0.3, lo, pst + 1.5, 1.5)
        if o is not None:
            A.append((first_raw, o)); lo = o + 0.2
    else:
        o = nearest(onsets, first_raw, lo, first_raw + 1.2, 1.1)
        if o is not None:
            A.append((first_raw, o))
            lo = o + 0.2
    # other phrase boundaries (starts of words after punctuation)
    for i in range(1, len(ws)):
        if not flags[i]:
            continue
        r = ws[i]['t0']
        o = nearest(onsets, r, lo, r + 1.05, 1.0)
        if o is not None:
            A.append((r, o)); lo = o + 0.2
    # paragraph end -> actual speech offset
    last_raw = ws[-1]['t1']
    off = nearest(offsets, last_raw, lo + 0.15, last_raw + 0.85, 0.85)
    if off is not None:
        A.append((last_raw, off))

# sanitize anchors: strictly increasing in both domains
A.sort()
clean_anchors = []
for r, a in A:
    if clean_anchors and (r <= clean_anchors[-1][0] + 0.05 or a <= clean_anchors[-1][1] + 0.08):
        # if actual moves backwards/too close, skip; if raw same keep better? skip
        continue
    clean_anchors.append((r, a))
A = clean_anchors
print('anchors:', len(A), 'first:', [(round(r, 2), round(a, 2)) for r, a in A[:6]], 'last:', [(round(r, 2), round(a, 2)) for r, a in A[-3:]])

def warp(t):
    if t <= A[0][0]:
        return A[0][1] + (t - A[0][0])
    if t >= A[-1][0]:
        return A[-1][1] + (t - A[-1][0]) * 0.9
    i = bisect.bisect_right(A, (t, 1e9)) - 1
    r0, a0 = A[i]; r1, a1 = A[i + 1]
    u = (t - r0) / max(1e-6, r1 - r0)
    return a0 + (a1 - a0) * u

# ---- apply warp ----
out_paras = []
for rp in raw_paras:
    ws = rp['words']; pst, pen = rp['part_start'], rp['part_end']
    wts = [{'w': w['w'], 't0': round(max(pst, min(pen, warp(w['t0']))), 3), 't1': round(max(pst, min(pen, warp(w['t1']))), 3)} for w in ws]
    # enforce word monotonic
    for i in range(1, len(wts)):
        if wts[i]['t0'] < wts[i - 1]['t0']:
            wts[i]['t0'] = wts[i - 1]['t0']
        if wts[i]['t1'] <= wts[i]['t0']:
            wts[i]['t1'] = round(wts[i]['t0'] + 0.06, 3)
    qs = []
    for q in rp['quotes']:
        a = wts[q['start']]['t0'] - 0.04
        b = wts[max(q['start'], q['end'] - 1)]['t1'] + 0.08
        qs.append({'a': round(a, 3), 'b': round(b, 3), 'speaker': q['speaker'], 'text': q['text'], 'w0': q['start'], 'w1': q['end']})
    out_paras.append({'i': rp['i'], 'part': rp['part'], 'part_start': rp['part_start'], 'part_end': rp['part_end'],
                      'speech_start': wts[0]['t0'], 'speech_end': wts[-1]['t1'], 'words': wts, 'quotes': qs})

# paragraph windows
for pi in range(0, 18, 2):
    A_ = out_paras[pi]; B_ = out_paras[pi + 1]
    cut = round((A_['speech_end'] + B_['speech_start']) / 2, 3)
    cut = max(A_['speech_end'] - 0.15, min(B_['speech_start'] + 0.15, cut))
    A_['start'] = layout['intro'] if pi == 0 else round(A_['part_start'] - 0.14, 3)
    A_['end'] = cut
    B_['start'] = cut
    B_['end'] = total if pi + 2 >= 18 else round(out_paras[pi + 2]['part_start'] - 0.14, 3)
for p in out_paras:
    for q in p['quotes']:
        q['a'] = max(p['start'], min(p['end'] - 0.1, q['a']))
        q['b'] = max(q['a'] + 0.1, min(p['end'], q['b']))
    qs = p['quotes']
    for i in range(len(qs) - 1):
        if qs[i]['b'] > qs[i + 1]['a'] - 0.03:
            qs[i]['b'] = round(max(qs[i]['a'] + 0.12, qs[i + 1]['a'] - 0.03), 3)

# ---- captions ----
caps = []
for p in out_paras:
    ws = p['words']; chunks, cur = [], []
    for i, w in enumerate(ws):
        cur.append(w)
        txt_now = ' '.join(x['w'] for x in cur)
        nxt = ws[i + 1]['w'] if i + 1 < len(ws) else ''
        sent = is_sent(w['w'])
        clause = is_clause(w['w']) and not w['w'].endswith('...')
        long_enough = len(txt_now) >= 15
        brk = False
        if sent and (len(cur) >= 2 or long_enough):
            brk = True
        elif clause and len(cur) >= 3 and len(txt_now) >= 12:
            brk = True
        elif len(cur) >= 4:
            if nxt and re.search(r'[.?!,]"?$', nxt) and i + 1 < len(ws) and len(txt_now + ' ' + nxt) <= 34:
                pass
            else:
                brk = True
        elif len(txt_now) >= 24:
            brk = True
        if brk:
            chunks.append(cur); cur = []
    if cur:
        chunks.append(cur)
    for k, ch in enumerate(chunks):
        t0 = ch[0]['t0'] - 0.04
        qn = chunks[k + 1][0]['t0'] - 0.04 if k + 1 < len(chunks) else p['end'] - 0.05
        t1 = qn if qn > t0 + 0.25 else t0 + 0.5
        txt = ' '.join(x['w'] for x in ch).replace('"', '')
        if p['i'] == 17 and 'Episode' in txt:
            continue
        caps.append({'t0': round(max(p['start'], t0), 3), 't1': round(min(p['end'], max(t1, t0 + 0.2)), 3), 'text': txt, 'pi': p['i']})
# enforce non-overlap & min duration per paragraph
for i in range(len(caps) - 1):
    a, b = caps[i], caps[i + 1]
    if b['t0'] < a['t0'] + 0.34:
        nt = round(a['t0'] + 0.34, 3)
        if b['pi'] == a['pi'] and nt < b['t1'] - 0.2:
            b['t0'] = nt
        a['t1'] = min(a['t1'], max(a['t0'] + 0.2, b['t0'] - 0.02))
        if a['t1'] <= a['t0'] + 0.15:
            a['t1'] = round(a['t0'] + 0.2, 3)
            if b['pi'] == a['pi']:
                b['t0'] = round(a['t1'] + 0.02, 3)
for i in range(len(caps)):
    if caps[i]['t1'] <= caps[i]['t0'] + 0.12:
        caps[i]['t1'] = round(caps[i]['t0'] + 0.25, 3)

out = {'total': total, 'frames': layout['frames'], 'fps': 30, 'intro': layout['intro'], 'layout': layout,
       'paras': out_paras, 'captions': caps, 'anchors': [[round(r, 3), round(a, 3)] for r, a in A]}
(EP / 'timing.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print('paras:')
for p in out_paras:
    print(f"  P{p['i']+1:2d} {p['start']:7.2f}-{p['end']:7.2f} ({p['end']-p['start']:5.1f}s) speech {p['speech_start']:6.2f}-{p['speech_end']:6.2f} words={len(p['words'])} quotes={len(p['quotes'])}")
print('quotes:')
for p in out_paras:
    for q in p['quotes']:
        print(f"  P{p['i']+1:2d} {q['speaker']:5s} {q['a']:7.2f}-{q['b']:7.2f} {q['text'][:60]}")
print('captions:', len(caps))
for c in caps[:16]:
    print(f"  {c['t0']:6.2f}-{c['t1']:6.2f} {c['text']}")
print('  ...')
for c in caps[-12:]:
    print(f"  {c['t0']:6.2f}-{c['t1']:6.2f} {c['text']}")
