from PIL import Image, ImageDraw
import glob, sys, os
SAFE={'tiktok':(220,140,480,60),'story':(250,48,250,48)}
def kind(f):
    n=os.path.basename(f)
    if 'tiktok' in n: return 'tiktok'
    if 'story' in n: return 'story'
    return None
def sheet(name):
    fs=sorted(glob.glob(f'/home/claude/experiment2/{name}/promo/*.png'))
    tall=[f for f in fs if Image.open(f).height>=1350]
    wide=[f for f in fs if f not in tall]
    h=620; ims=[]
    for f in tall:
        im=Image.open(f).convert('RGB'); k=kind(f)
        if k:
            d=ImageDraw.Draw(im,'RGBA'); t,r,b,l=SAFE[k]; W,H=im.size
            for box in [(0,0,W,t),(0,H-b,W,H),(W-r,0,W,H),(0,0,l,H)]: d.rectangle(box,fill=(255,0,0,70))
        ims.append(im.resize((int(im.width*h/im.height),h)))
    W=sum(i.width for i in ims)+8*(len(ims)+1)
    c=Image.new('RGB',(W,h+16+260),'white'); x=8
    for i in ims: c.paste(i,(x,8)); x+=i.width+8
    x=8
    for f in wide:
        im=Image.open(f).convert('RGB'); im=im.resize((int(im.width*250/im.height),250)); c.paste(im,(x,h+16)); x+=im.width+8
    c.save(f'/home/claude/experiment2/shots/{name}-promo-sheet.png')
for n in ['haiku','opus']: sheet(n)
