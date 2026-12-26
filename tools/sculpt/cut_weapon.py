import sys; from PIL import Image, ImageFilter; import numpy as np; from scipy import ndimage as nd
im = Image.open(sys.argv[1]).convert('RGB').crop((498, 606, 824, 782)); im = im.resize((im.width * 4, im.height * 4), Image.LANCZOS); a = np.asarray(im).astype(float); bg = np.median(a[:40].reshape(-1, 3), 0)
m = np.abs(a - bg).max(-1) > 26; m = nd.binary_closing(m, iterations=3); lab, n = nd.label(m); size = nd.sum(m, lab, range(1, n + 1)); keep = lab == 1 + int(np.argmax(size)); keep = nd.binary_fill_holes(keep) & (np.abs(a - bg).max(-1) > 14) | nd.binary_erosion(keep, iterations=1)
al = Image.fromarray((keep * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)); out = Image.new('RGB', im.size, 'white'); out.paste(im, (0, 0), al); out.save(sys.argv[2]); print(out.size, n)
