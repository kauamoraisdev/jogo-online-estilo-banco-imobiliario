#!/bin/bash
# Fila para nao travar a maquina (4 nucleos, varios agentes).  vez.sh nav <cmd>  = teste com navegador (2 ao mesmo tempo) ; vez.sh blender <cmd> = Blender/Cycles (1 por vez)
T=$1; shift; N=1; [ "$T" = nav ] && N=2; D=/tmp/vez; mkdir -p $D
while :; do for i in $(seq $N); do exec 9>$D/$T.$i; if flock -n 9; then "$@"; exit $?; fi; done; sleep 1; done
