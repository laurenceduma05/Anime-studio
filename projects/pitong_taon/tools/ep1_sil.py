import json, re, subprocess, sys
wsj = json.load(open('/tmp/ep1_align.json'))
a = float(sys.argv[1]); b = float(sys.argv[2])
print('whisper segments:')
for seg in wsj['transcription']:
    f = seg['offsets']['from'] / 1000; t = seg['offsets']['to'] / 1000
    if t >= a and f <= b:
        print(f'  {f:7.2f} {t:7.2f}  {seg["text"][:90]}')
# silences from vo_full.wav via layout
from pathlib import Path
layout = json.load(open(Path(__file__).resolve().parents[1] / 'audio' / 'work' / 'audio_layout.json'))
for p in layout['parts']:
    print('part', p['n'], p['start'], p['end'])
