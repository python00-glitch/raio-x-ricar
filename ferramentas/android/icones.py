# Desenha o ícone do Android a partir da logo em vidro. Uso: python icones.py "LOGO NOVA LOJA 2026.svg"
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(AQUI)); sys.dont_write_bytecode = True
import logo_vidro as L
from PIL import Image
p = L.ler(sys.argv[1]); d = f'{AQUI}/res/mipmap-xxxhdpi'; branco = lambda q: np.dstack([np.ones(q[0].shape + (3,), np.float32), np.maximum(q[0], q[1])])
L.icone(p, 768).resize((192, 192), Image.LANCZOS).save(f'{d}/icone.png', optimize=True); L.fundo(432).save(f'{d}/icone_fundo.png', optimize=True)
L.frente(p, 432, .66).save(f'{d}/icone_frente.png', optimize=True); L.frente(p, 432, .66, branco).save(f'{d}/icone_mono.png', optimize=True)
