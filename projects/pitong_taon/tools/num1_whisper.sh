#!/usr/bin/env bash
E=/home/stuxnet/creatures/pip/_src/ears
W=$E/whisper-bin/whisper-bin-ubuntu-x64
GOMP=$(dirname "$(find "$E/extra_libs/root" -name 'libgomp.so*' | head -1)")
export LD_LIBRARY_PATH="$W:$GOMP"
AUDIO=${1:-/mnt/c/Users/laure/Videos/Anim_Studio/projects/pitong_taon/audio/work/num1_16k.wav}
OUT=${2:-/tmp/num1_tl}
MODEL=${3:-ggml-base.bin}
cd "$W"
./whisper-cli -m "$E/models/$MODEL" -f "$AUDIO" -l tl -t 3 -otxt -osrt -of "$OUT" -np > "$OUT.log" 2>&1
echo "exit=$?"
cat "$OUT.txt"
