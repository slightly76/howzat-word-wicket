"""Draw the original masthead sprites on a deliberately low-resolution grid.

Optional art tool: run with Python and Pillow. The committed PNG is used by
Vite directly; Python is not required to build or play the game.
"""
from pathlib import Path
from PIL import Image, ImageDraw

W, H = 320, 64
image = Image.new("RGB", (W, H), "#a4c5d8")
draw = ImageDraw.Draw(image)
ink = "#263f35"
white = "#f3f3ed"
grass = "#79a263"
def rect(x, y, w, h, colour):
    draw.rectangle((x, y, x+w-1, y+h-1), fill=colour)
def polygon(points, colour, outline=None):
    draw.polygon(points, fill=colour, outline=outline)
def line(points, colour, width=1):
    draw.line(points, fill=colour, width=width)
def cloud(x, y):
    rect(x+6, y, 13, 3, white)
    rect(x+3, y+3, 23, 3, white)
    rect(x, y+6, 30, 2, white)
    rect(x+8, y+8, 18, 1, "#c6d7df")
def tree(x, y):
    rect(x+9, y+14, 3, 12, "#6f7161")
    polygon([(x,y+9),(x+3,y+9),(x+3,y+4),(x+7,y+4),(x+7,y),
             (x+15,y),(x+15,y+3),(x+20,y+3),(x+20,y+8),
             (x+23,y+8),(x+23,y+18),(x+19,y+18),(x+19,y+22),
             (x+5,y+22),(x+5,y+18),(x,y+18)], "#608862")
    rect(x+7,y+3,8,4,"#83a477")
    rect(x+3,y+10,6,6,"#83a477")
    rect(x+13,y+8,7,5,"#709969")
    rect(x+10,y+17,9,4,"#4c7358")
def house(x, y, w, wall="#bfa99a", roof="#5b6c85"):
    rect(x+3,y+5,w-6,18,wall)
    polygon([(x,y+6),(x+7,y),(x+w-8,y),(x+w-1,y+6)],roof)
    rect(x+1,y+6,w-2,2,"#43566a")
    rect(x+w-9,y-4,3,6,"#96635b")
    for k in range(x+6,x+w-6,7):
        rect(k,y+11,4,6,"#536a78");rect(k,y+11,1,6,"#e2ded6")
        rect(k,y+13,4,1,"#e2ded6")
    rect(x+w//2-2,y+16,4,7,"#6e655f")
    rect(x+3,y+21,w-6,2,"#94897e")
def tile(x,y,letter,colour,light,shade):
    # Small bevel, two-pixel outline and a compact, hand-placed 5x7 glyph.
    polygon([(x+2,y),(x+15,y),(x+17,y+2),(x+17,y+15),
             (x+15,y+17),(x+2,y+17),(x,y+15),(x,y+2)],ink)
    rect(x+2,y+2,14,14,colour)
    rect(x+2,y+2,14,2,light)
    rect(x+2,y+14,14,2,shade)
    glyphs={
      "A":["01110","10001","10001","11111","10001","10001","10001"],
      "B":["11110","10001","10001","11110","10001","10001","11110"],
      "C":["01111","10000","10000","10000","10000","10000","01111"],
      "W":["10001","10001","10001","10101","10101","10101","01010"],
    }
    for j,row in enumerate(glyphs[letter]):
        for i,bit in enumerate(row):
            if bit=="1":
                rect(x+4+i*2,y+3+j*12//7,2,((j+1)*12//7)-(j*12//7),white if letter=="B" else ink)
# A continuous flat daylight scene, with no backing plate under the wordmark.
cloud(49,6);cloud(229,8);cloud(145,2)
for x,y in [(0,24),(21,29),(62,23),(86,30),(117,39),(176,39),(214,25),
            (239,29),(292,22),(306,25)]:
    tree(x,y)
house(2,36,35,"#a97970")
house(72,37,29)
house(108,44,26,"#b29280")
house(188,43,25,"#bfa99a")
house(220,37,34,"#b4877b")
house(290,39,30)
# Fence and pitch.
rect(0,54,W,10,grass)
for x in range(0,W,6):
    rect(x,51,2,5,"#e4e4db")
rect(0,53,W,1,"#e4e4db")
rect(0,61,W,3,"#678d55")
for x in (4,61,77,94,148,182,224,252,314):
    line([(x,61),(x-2,58)],"#517d50")
    line([(x,61),(x+2,57)],"#517d50")
# Left: willow blade and dark grip, crisp pixel silhouette.
polygon([(5,7),(9,3),(13,3),(32,22),(26,28),(6,11)],ink)
polygon([(8,7),(12,5),(30,22),(26,25)],"#4b5559")
for x,y in [(12,8),(16,12),(20,16),(24,20)]:
    line([(x,y),(x-2,y+3)],"#788087",2)
polygon([(25,19),(29,16),(33,17),(61,44),(61,49),(56,54),
         (51,54),(23,26),(23,22)],ink)
polygon([(26,21),(30,18),(33,19),(59,44),(59,48),(55,51),
         (52,51),(25,25)],"#d8d5c8")
polygon([(27,21),(30,19),(55,44),(52,47),(26,24)],"#f0eee5")
line([(33,25),(54,46)],"#aaa99e")
# Motion and impact pixels.
line([(20,48),(30,44),(34,40)],white,2)
line([(24,53),(35,49),(40,44)],white,2)
tile(48,6,"A","#c2a25d","#dbc28c","#947e49")
tile(65,25,"B","#42855c","#70a57a","#306344")
tile(56,45,"C","#c2a25d","#dbc28c","#947e49")
for x,y,w,h in [(43,12,3,2),(43,19,2,4),(62,16,3,2),(80,20,2,3),(76,46,3,2)]:
    rect(x,y,w,h,white)
# Right: three separate pale stumps and two displaced bails.
for x,top in [(283,23),(295,25),(307,23)]:
    rect(x,top,6,60-top,ink)
    rect(x+1,top+1,4,59-top,"#d0cfc3")
    rect(x+1,top+1,2,59-top,"#f0eee5")
    rect(x,59,6,2,"#586a52")
polygon([(278,12),(288,4),(291,4),(294,8),(283,16),(280,16)],ink)
polygon([(280,12),(288,6),(290,6),(292,8),(282,14)],"#e1dfd5")
polygon([(303,6),(316,11),(318,14),(317,17),(314,17),(301,11),(301,8)],ink)
polygon([(303,8),(316,13),(316,15),(303,10)],"#e1dfd5")
line([(293,19),(292,12)],white,2)
line([(299,19),(303,15)],white,2)
for x,y,w,h in [(232,29,15,2),(237,34,12,2),(230,39,17,2),(242,44,5,2)]:
    rect(x,y,w,h,white)
tile(263,30,"W","#c2a25d","#dbc28c","#947e49")
line([(281,34),(287,32)],white,2)
line([(281,43),(288,46)],white,2)
out = Path(__file__).resolve().parent.parent / "src/assets/art/pavilion-masthead.png"
image.save(out, optimize=True)
