#!/usr/bin/env bash
E=/home/stuxnet/creatures/pip/_src/ears
W=$E/whisper-bin/whisper-bin-ubuntu-x64
GOMP=$(dirname "$(find "$E/extra_libs/root" -name 'libgomp.so*' | head -1)")
export LD_LIBRARY_PATH="$W:$GOMP"
AUDIO=${1:-/mnt/c/Users/laure/Videos/Anim_Studio/projects/pitong_taon/audio/work/vo16k.wav}
cd "$W"
./whisper-cli -m "$E/models/ggml-base.bin" -f "$AUDIO" -l tl -t 3 -dtw base -ojf -oj -of /tmp/ep1_dtw -np > /tmp/ep1_dtw.log 2>&1
echo "exit=$? $(date +%T)"
tail -2 /tmp/ep1_dtw.log
ls -la /tmp/ep1_dtw.json
