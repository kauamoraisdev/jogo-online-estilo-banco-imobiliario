#!/bin/bash
# Baixa as gravacoes CC0 que os scripts daqui usam (lista em docs/CREDITOS.md), na versao exata em que o som foi montado. Nao vai para o repositorio.
# bash fontes.sh pasta/src   ; depois: FONTES=pasta/src/ python3 efeitos.py ; python3 musica.py ; python3 ambiente.py ; python3 monta.py
set -e; F=${1:?diga a pasta}; mkdir -p "$F"; cd "$F"
pega() { # pasta, repositorio, versao, caminhos
  local d=$1 r=$2 v=$3; shift 3; [ -d $d/.git ] || git clone -q --filter=blob:none --no-checkout https://github.com/$r $d
  git -C $d sparse-checkout set --no-cone "$@"; git -C $d checkout -q $v; echo "$d $(du -sh --exclude=.git $d | cut -f1)"; }
pega karoryfer.meatbass sfzinstruments/karoryfer.meatbass ac9e859564bda286ab5ec672d00ff1aa2fef2895 '/Samples/pizz' '/LICENSE'
pega karoryfer.swirly-drums sfzinstruments/karoryfer.swirly-drums c40dafe0011cb2e54c0c220ff0fa308a11fc60f5 '/Samples/snare_main' '/Samples/snare_stir' '/Samples/ride' '/Samples/hat_foot' '/license'
pega VCSL sgossner/VCSL 7f9e4b50cf48d03092cbcb8091c77bc67cd81409 '/Idiophones/Struck Idiophones/Vibraphone' '/LICENSE'
pega VSCO-2-CE sgossner/VSCO-2-CE 52ceb8232052f43e60090dbdccc6eff7d0252ac2 '/LICENSE' '/Percussion/Timpani' '/Strings/Cello Section/trem' '/Strings/Viola Section/trem' '/Brass/Trumpet/harmonM-sus' '/Woodwinds/Clarinet/susLong' '/VSCO 1 Percussion/varMetal/Gong' '/Keys/Upright Piano'
pega opengameart-kenney-sound-effect zuujis-cc0/opengameart-kenney-sound-effect 675577412f226513294863c9a4ef8271f46cd7f2 '/54-casino*' '/50-rpg*'
pega kap mge372585-png/kenney-audio-packs 72299517d40a4b0f04e2bb9cfc425ad4f9203813 '/kenney_impact-sounds.zip'
Z=zuujis-cc0/opengameart-sound-effect
pega z-3 $Z-3 3b62423ed6c29b2a5e173209edb3686f8dff6c18 '/creaky-door-hinge-spooky'
pega z-8 $Z-8 f6a6985c6e6afd51e6219e77f01a789f82cc0c66 '/rain-on-window-loop' '/stone-door' '/various-sound-effects' '/amb-rain-loop-1/*.wav' '/storm-arwen-2022'
pega z-9 $Z-9 4c8ca812745b12d1bc4322097e7869a861de629e '/pencil-sounds/**/*.flac' '/playing-card-sounds' '/rain-long-thunder' '/various-paper-sound-effects/**/*.wav' '/bones-rattle' '/10-book-page-flips' '/4-door-closes' '/100-cc0-sfx-2/sfx_100_v2/sfx100v2_thunder_01.ogg'
pega z-10 $Z-10 538d3bddc49aa1df623de928267b7c7bcdfad7a6 '/sound-effects-pack/**/pageturn*' '/100-cc0-metal-and-wood-sfx/**/wood_squeak*' '/door-lock-sounds'
pega z-11 $Z-11 a9b33a0416afc42cff1f4fbbe86b80396819818d '/2-dice-roll-29-throws' '/fantasy-sound-effects-tinysized-sfx' '/fantasy-weapons-and-apparel-sfx-library/**/boots*' '/fantozzis-footsteps-grasssand-stone/**/*Stone*.flac'
pega z-12 $Z-12 d599dc24f1c1be92bf43dd92205bcab18a6b9e3d '/ticking-clock*'
mkdir -p imp; python3 -I -m zipfile -e kap/kenney_impact-sounds.zip imp
# os scripts contam com nomes sem espaco
for d in z-* opengameart-kenney-sound-effect; do find $d -depth -name '* *' -not -path '*/.git/*' | while IFS= read -r a; do b=$(basename "$a"); mv -n "$a" "$(dirname "$a")/${b// /_}"; done; done
# soltos: o lapis e os passos na pedra, numa pasta so
mkdir -p solto; find z-9/pencil-sounds z-11/fantozzis* -name '*.flac' -exec cp -n {} solto/ \;
echo pronto
