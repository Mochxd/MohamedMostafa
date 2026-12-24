# Turns a photo with a plain white background into portrait.js.
# Usage: python3 tools/portrait.py photo.jpg   (needs numpy and pillow)
import base64, sys
import numpy as np
from PIL import Image, ImageFilter
from collections import deque
im=Image.open(sys.argv[1]).convert('L')
im=im.crop((62,28,392,488))  # head and shoulders: left, top, right, bottom
W=170;H=round(W*460/330)
g=np.asarray(im.filter(ImageFilter.GaussianBlur(.8)).resize((W,H),Image.LANCZOS)).astype(float)
# background: flood from the top edges over near white
bg=np.zeros((H,W),bool);q=deque([(0,x) for x in range(W)]+[(y,0) for y in range(H)]+[(y,W-1) for y in range(H)])
while q:
    y,x=q.popleft()
    if 0<=y<H and 0<=x<W and not bg[y,x] and g[y,x]>238:
        bg[y,x]=True;q.extend([(y+1,x),(y-1,x),(y,x+1),(y,x-1)])
v=g/255
blur=np.asarray(Image.fromarray((v*255).astype('uint8')).filter(ImageFilter.GaussianBlur(6))).astype(float)/255
tone=np.clip(np.clip((v-.08)/.72,0,1)**1.7+(v-blur)*1.5,0,1)
t=np.clip(.16+.85*tone**.8,0,1)
yy=np.arange(H)[:,None]/H
cx=np.abs(np.arange(W)[None,:]/W-.5)*2
fade=np.clip((1-yy)/.30,0,1)*np.clip((1.02-cx)/.25,0,1)
hood=(yy>.70)&(v>.62)
tone=np.where(hood,tone*.5,tone);t=t*fade
t[bg]=0
# error diffusion, alternating direction
e=t.copy();pts=[]
for y in range(H):
    xs=range(W) if y%2==0 else range(W-1,-1,-1);d=1 if y%2==0 else -1
    for x in xs:
        o=e[y,x];n=1. if o>.5 else 0.;r=o-n
        if n and not bg[y,x]:pts.append((x,y,int(40+215*tone[y,x])))
        for dx,dy,k in((d,0,7),(-d,1,3),(0,1,5),(d,1,1)):
            if 0<=x+dx<W and y+dy<H:e[y+dy,x+dx]+=r*k/16
print(W,H,len(pts))
b=base64.b64encode(np.array(pts,dtype=np.uint8).tobytes()).decode()
open('portrait.js','w').write(f"// My photo as dots: x, y and brightness bytes on a {W} by {H} grid.\nconst PORTRAIT = {{ w: {W}, h: {H}, dots: '{b}' }};\n")
