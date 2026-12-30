# junta voz, música, efeitos e imagem. Uso: bash mixar.sh PASTA SAIDA.mp4   (espera imagem.mp4, voz48.wav, musica.wav e efeitos.wav na pasta)
cd "$1" && ffmpeg -y -loglevel error -i voz48.wav -i musica.wav -i efeitos.wav -filter_complex "
[0:a]adelay=250|250,apad=whole_dur=43,highpass=f=85,equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=6:release=120:makeup=2,loudnorm=I=-15:TP=-2:LRA=6,aresample=48000,asplit=2[v][vc];
[1:a]volume=-8dB[m0];[m0][vc]sidechaincompress=threshold=0.03:ratio=5:attack=12:release=260[m];
[2:a]volume=-11dB[e];
[v][m][e]amix=inputs=3:normalize=0,alimiter=limit=0.89:level=false,loudnorm=I=-14:TP=-1.2:LRA=9,aresample=48000,atrim=0:43[a]" -map "[a]" -c:a pcm_s16le som.wav || exit 1
[ -f imagem.mp4 ] && ffmpeg -y -loglevel error -i imagem.mp4 -i som.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 19 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart -shortest "$2"; ffmpeg -hide_banner -i som.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|LRA|Peak):" | tr '\n' ' '
