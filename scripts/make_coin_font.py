# Bouwt een mini-kleurlettertype met één teken (U+E000): het getekende muntje uit de geldbalk.
import math, sys, base64
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.colorLib.builder import buildCOLR, buildCPAL

UPM = 1000
CX, CY = 560, 340
S = 26.0

def circle(pen, cx, cy, r, reverse=False, n=16):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    if reverse: pts = pts[::-1]
    # kwadratische bogen: controlepunten op afstand r/cos(pi/n)
    k = 1 / math.cos(math.pi / n)
    ctrl = []
    for i in range(n):
        a = 2 * math.pi * (i + 0.5) / n
        ctrl.append((cx + r * k * math.cos(a), cy + r * k * math.sin(a)))
    if reverse: ctrl = ctrl[::-1][1:] + ctrl[::-1][:1]
    pen.moveTo(tuple(map(round, pts[0])))
    for i in range(n):
        c = ctrl[i]
        p = pts[(i + 1) % n]
        pen.qCurveTo(tuple(map(round, c)), tuple(map(round, p)))
    pen.closePath()

def disc(r):
    p = TTGlyphPen(None); circle(p, CX, CY, r); return p.glyph()
def ring(r1, r2):
    p = TTGlyphPen(None); circle(p, CX, CY, r2); circle(p, CX, CY, r1, reverse=True); return p.glyph()
def shine():
    # boogje linksboven (svg: van (14,13) naar (20,10)), als dikke streep
    p = TTGlyphPen(None)
    pts = []
    for i in range(7):
        a = math.radians(205 - i * 12)
        pts.append(a)
    r_out, r_in = 9.0 * S + 34, 9.0 * S - 34
    outer = [(CX + r_out * math.cos(a), CY + r_out * math.sin(-a + math.pi)) for a in pts]
    # eenvoudige vorm: veelhoek langs de boog
    outer = [(CX + r_out * math.cos(math.radians(a)), CY + r_out * math.sin(math.radians(a))) for a in range(125, 85, -8)]
    inner = [(CX + r_in * math.cos(math.radians(a)), CY + r_in * math.sin(math.radians(a))) for a in range(85, 126, 8)]
    allp = outer + inner
    p.moveTo(tuple(map(round, allp[0])))
    for q in allp[1:]: p.lineTo(tuple(map(round, q)))
    p.closePath()
    return p.glyph()

glyphs = {
    '.notdef': TTGlyphPen(None).glyph(),
    'coin': disc(1),  # basisglyph (wordt vervangen door kleurlagen)
    'c_outline': disc(17.75 * S),
    'c_fill': disc(14.25 * S),
    'c_ring': ring(8.5 * S, 11.5 * S),
    'c_shine': shine(),
}
# basisglyph (zonder kleursupport): gewoon een volle schijf
glyphs['coin'] = disc(17.75 * S)
order = list(glyphs.keys())
fb = FontBuilder(UPM, isTTF=True)
fb.setupGlyphOrder(order)
fb.setupCharacterMap({0xE000: 'coin'})
fb.setupGlyf(glyphs)
adv = 1120
fb.setupHorizontalMetrics({g: (adv if g != '.notdef' else 500, 0) for g in order})
fb.setupHorizontalHeader(ascent=800, descent=-200)
fb.setupNameTable({'familyName': 'ScoopCoin', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
fb.setupPost()
pal = [(0x2F/255, 0x2A/255, 0x26/255, 1), (0xD6/255, 0xA5/255, 0x48/255, 1), (0xE9/255, 0xA1/255, 0x3B/255, 1), (1, 1, 1, 0.8)]
fb.font['CPAL'] = buildCPAL([pal])
fb.font['COLR'] = buildCOLR({'coin': [('c_outline', 0), ('c_fill', 1), ('c_ring', 2), ('c_shine', 3)]})
fb.font.flavor = 'woff2'
out = sys.argv[1]
fb.save(out)
print(len(open(out, 'rb').read()), 'bytes')
