#!/usr/bin/env bash
# Generic whisper.cpp runner (WSL side) for word alignment. Usage: whisper.sh <16k.wav> <outprefix> [model] [lang]
# Env: WHISPER_DIR = folder with models/ and whisper-bin/whisper-bin-ubuntu-x64 (default: shared ears dir).
E=${WHISPER_DIR:-/home/stuxnet/creatures/pip/_src/ears}
W=$E/whisper-bin/whisper-bin-ubuntu-x64
GOMP=$(dirname "$(find "$E/extra_libs/root" -name 'libgomp.so*' | head -1)")
export LD_LIBRARY_PATH="$W:$GOMP"
AUDIO=${1:?usage: whisper.sh <16k.wav> <outprefix> [model] [lang]}
OUT=${2:?usage: whisper.sh <16k.wav> <outprefix> [model] [lang]}
MODEL=${3:-ggml-base.bin}
LANG=${4:-tl}
cd "$W"
./whisper-cli -m "$E/models/$MODEL" -f "$AUDIO" -l "$LANG" -t 3 -dtw base -ojf -oj -of "$OUT" -np > "$OUT.log" 2>&1
echo "exit=$? $(date +%T)"
tail -2 "$OUT.log"
ls -la "$OUT.json"
