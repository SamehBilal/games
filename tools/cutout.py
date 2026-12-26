"""Cuts a character or a box out of a picture, for assets/cutouts/ (see js/cutouts.js).

python tools/cutout.py <isnet-general-use.onnx> <picture> <out.webp> [left top right bottom]

The model is on the releases page of github.com/danielgatis/rembg and isn't kept here. Needs numpy, pillow and onnxruntime.
The four numbers crop the picture first: one character close up comes out far better than a whole scene.
It prints where the cut-out sits in the picture, which is what `stage` in js/cutouts.js needs.
"""
import sys
import numpy as np
import onnxruntime as ort
from PIL import Image

model, src, out, *box = sys.argv[1:]
im = Image.open(src).convert('RGB')
left, top, right, bottom = map(int, box) if box else (0, 0, *im.size)
im = im.crop((left, top, right, bottom))
net = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
x = np.asarray(im.resize((1024, 1024), Image.LANCZOS), dtype=np.float32) / 255 - .5
m = net.run(None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
m = Image.fromarray(((m - m.min()) / (m.max() - m.min()) * 255).astype('uint8')).resize(im.size, Image.LANCZOS)
a = np.clip((np.asarray(m, dtype=np.float32) / 255 - .25) / .6, 0, 1)
l, t, r, b = Image.fromarray(((a > .3) * 255).astype('uint8')).getbbox()
im.putalpha(Image.fromarray((a * 255).astype('uint8')))
im = im.crop((l, t, r, b))
im.thumbnail((640, 640))
im.save(out, quality=84, method=6)
print([left + l, top + t, left + r, top + b], im.size)
