# 把门上的字画成贴图（白=字，黑=门漆）
from PIL import Image,ImageDraw,ImageFont
for name,txt in (("mj","打麻将"),("ask","问件事")):
    W,H=1000,2200
    im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im)
    F=ImageFont.truetype("../字体/原件/wdxllubrifontsc_WDXLLubrifontSC-Regular.ttf",560)
    for i,c in enumerate(txt):
        b=d.textbbox((0,0),c,font=F); w,h=b[2]-b[0],b[3]-b[1]
        d.text(((W-w)/2-b[0], 560+i*560-h/2-b[1]-20),c,font=F,fill=255)
    im.save(f"渲染/字_{name}.png")
