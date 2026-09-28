#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
生成 canonical 乌萨奇（うさぎ / Usagi）风格 bread537 精灵源图。
基于 Chiikawa 官网角色页面参考图修正（2026-09-21）。

Canonical 特征（来自 Chiikawa 官网角色页截图）：
- 身体：奶油色/米色 (#FAEBD7)，单一圆润 chibi 形状，大头小身
- 耳朵：长耳朵，向下稍垂，外耳奶油色，内耳粉色
- 眼睛：小黑点，无高光
- 美颊：粉色椭圆形（非三条斜线）
- 嘴巴：小 w 形
- 尾巴：白色蓬松圆尾巴（非螺旋）
- 四肢：极短
- 糖霜纹路：耳朵上的白色锯齿纹（蜜瓜包/面包元素，保留）
"""
from PIL import Image, ImageDraw
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC  = os.path.join(ROOT, 'generated-images')
os.makedirs(SRC, exist_ok=True)

W, H = 566, 672
BG   = (255, 192, 203)     # 浅粉底（process.js 切断基准）

# ---- 调色板（基于官网参考图修正） ----
C_BODY      = (250, 235, 210)   # 奶油色身体
C_BODY_DK   = (232, 215, 185)   # 深奶油色
C_EAR       = (250, 235, 210)   # 外耳奶油色（与身体同色）
C_EAR_IN    = (255, 150, 180)   # 内耳粉色（更明显）
C_EYE       = (20, 15, 15)      # 小黑点眼睛
C_BLOUSH    = (255, 150, 170)   # 粉色椭圆美颊
C_BROW      = (101, 67, 33)     # 棕色眉毛
C_MOUTH     = (210, 110, 80)    # 嘴巴颜色
C_HAND      = (250, 235, 210)   # 手掌颜色（与身体同色）
C_FEET      = (250, 235, 210)   # 脚颜色（与身体同色）
C_TAIL      = (255, 255, 255)   # 白色蓬松尾巴
C_TAIL_DK   = (230, 230, 230)   # 尾巴阴影
C_ICING     = (255, 255, 255)   # 白色糖霜纹路
C_BEACH_SND = (210, 180, 140)
C_SUIT_BRN  = (160, 120, 80)

CX, CY = 283, 370          # 躯干中心
HCX, HCY = CX, CY - 105    # 头部中心


# ---------- 通用绘制函数 ----------

def draw_body(d, tilt=0):
    # 小圆身体，奶油色（chibi 风格：大头小身）
    d.ellipse([CX-55, CY-40, CX+55, CY+55], fill=C_BODY, outline=C_BODY_DK, width=2)

def draw_head(d):
    # 大圆头部，奶油色
    d.ellipse([HCX-72, HCY-72, HCX+72, HCY+72], fill=C_BODY, outline=C_BODY_DK, width=2)

def draw_ears(d):
    for sgn in (-1, 1):
        ex = HCX + sgn * 55  # 耳朵更向外
        # 长耳朵，向下稍垂，外耳奶油色，内耳粉色
        d.ellipse([ex-18, HCY-128, ex+18, HCY-20], fill=C_EAR, outline=C_BODY_DK, width=2)
        d.ellipse([ex-12, HCY-118, ex+12, HCY-25], fill=C_EAR_IN)
        # 白色糖霜纹路（蜜瓜包装饰，面包元素）
        for i in range(6):
            y0 = HCY - 110 + i * 12
            off = 5 if i % 2 == 0 else -5
            d.line([ex-12, y0, ex+12, y0+off], fill=C_ICING, width=2)

def draw_face(d, mouth_type='neutral', eye_type='normal', brow_type='normal'):
    # 眼睛：小黑点，无高光
    ey = HCY - 6
    if mouth_type == 'sleep':
        # 闭眼：两条弧线
        for sgn in (-1, 1):
            d.arc([HCX+sgn*16-6, ey-7, HCX+sgn*16+6, ey+1], 300, 60, fill=C_BROW, width=2)
    else:
        for sgn in (-1, 1):
            d.ellipse([HCX+sgn*16-5, ey-5, HCX+sgn*16+5, ey+5], fill=C_EYE)
        if eye_type == 'surprise':
            for sgn in (-1, 1):
                d.ellipse([HCX+sgn*16-7, ey-7, HCX+sgn*16+7, ey+7], fill=C_EYE)
                d.ellipse([HCX+sgn*16-2, ey-2, HCX+sgn*16+2, ey+2], fill=(60,50,40))

    # 美颊：粉色椭圆形（非三条斜线）—— 基于官网参考图
    for sgn in (-1, 1):
        bx = HCX + sgn * 36
        d.ellipse([bx-8, HCY+6, bx+8, HCY+18], fill=C_BLOUSH)

    # 眉毛
    for sgn in (-1, 1):
        bx = HCX + sgn * 16
        if brow_type == 'angry':
            d.line([bx-16, ey-22, bx+16, ey-6], fill=C_BROW, width=3)
        elif brow_type == 'up':
            d.arc([bx-14, ey-24, bx+14, ey-4], 210, 350, fill=C_BROW, width=2)
        elif brow_type == 'down':
            d.arc([bx-14, ey-20, bx+14, ey-2], 190, 330, fill=C_BROW, width=2)
        else:
            d.arc([bx-14, ey-22, bx+14, ey-2], 200, 340, fill=C_BROW, width=2)

    # 嘴巴
    my = HCY + 14
    if mouth_type == 'smile':
        d.arc([HCX-11, my-2, HCX+11, my+14], 260, 80, fill=C_MOUTH, width=2)
    elif mouth_type == 'angry':
        d.line([HCX-11, my+10, HCX+11, my+10], fill=C_MOUTH, width=2)
    elif mouth_type == 'surprise':
        d.ellipse([HCX-7, my-2, HCX+7, my+12], outline=C_MOUTH, width=2)
    elif mouth_type == 'eat':
        d.arc([HCX-9, my+4, HCX+9, my+16], 300, 60, fill=C_MOUTH, width=2)
    elif mouth_type == 'sleep':
        d.arc([HCX-8, my-4, HCX+8, my+4], 300, 60, fill=C_BROW, width=2)
    elif mouth_type == 'jump':
        d.arc([HCX-11, my-4, HCX+11, my+16], 260, 80, fill=C_MOUTH, width=2)
    elif mouth_type == 'dance':
        d.arc([HCX-11, my-2, HCX+11, my+14], 260, 80, fill=C_MOUTH, width=2)
    elif mouth_type == 'wave':
        d.arc([HCX-9, my-2, HCX+9, my+12], 260, 80, fill=C_MOUTH, width=2)
    elif mouth_type == 'shy':
        d.arc([HCX-7, my+2, HCX+7, my+10], 300, 60, fill=C_MOUTH, width=2)
    elif mouth_type == 'beach':
        d.arc([HCX-9, my-2, HCX+9, my+12], 260, 80, fill=C_MOUTH, width=2)
    elif mouth_type == 'travel':
        d.arc([HCX-9, my-2, HCX+9, my+12], 260, 80, fill=C_MOUTH, width=2)
    elif mouth_type == 'walk':
        d.arc([HCX-7, my+2, HCX+7, my+10], 300, 60, fill=C_MOUTH, width=2)
    elif mouth_type == 'roll':
        d.arc([HCX-9, my+4, HCX+9, my+14], 300, 60, fill=C_MOUTH, width=2)
    elif mouth_type == 'hang':
        d.arc([HCX-7, my+2, HCX+7, my+10], 300, 60, fill=C_MOUTH, width=2)
    else:  # neutral
        d.arc([HCX-8, my+2, HCX+8, my+10], 300, 60, fill=C_MOUTH, width=2)

    # 舌头仅 eat 保留（进食自然）
    if mouth_type == 'eat':
        d.ellipse([HCX-3, my+12, HCX+5, my+20], fill=(230,150,140))


def draw_arms(d, mode):
    """mode: down / up / wave / angry / eat / jump / dance / shy / travel / roll / beach / hang"""
    if mode == 'down':
        for sgn in (-1, 1):
            hx = CX + sgn*70; hy = CY+45
            d.ellipse([hx-10, hy, hx+10, hy+25], fill=C_HAND)
            d.line([CX+sgn*58, CY+28, hx, hy], fill=C_BODY_DK, width=9)
    elif mode == 'up':
        for sgn in (-1, 1):
            hx = CX + sgn*58; hy = CY-58
            d.ellipse([hx-10, hy, hx+10, hy+25], fill=C_HAND)
            d.line([CX+sgn*58, CY+18, hx, hy], fill=C_BODY_DK, width=9)
    elif mode == 'wave':
        d.ellipse([CX-78-10, CY+45, CX-78+10, CY+70], fill=C_HAND)
        d.line([CX-58, CY+28, CX-78, CY+45], fill=C_BODY_DK, width=9)
        hx = CX+68; hy = CY-68
        d.ellipse([hx-10, hy, hx+10, hy+25], fill=C_HAND)
        d.line([CX+58, CY+18, hx, hy], fill=C_BODY_DK, width=9)
        d.line([hx, hy, hx+12, hy-10], fill=C_HAND, width=6)
    elif mode == 'angry':
        for sgn in (-1, 1):
            hx = CX + sgn*62; hy = CY+22
            d.ellipse([hx-12, hy, hx+12, hy+28], fill=C_HAND)
            d.line([CX+sgn*55, CY+14, hx, hy], fill=C_BODY_DK, width=9)
    elif mode == 'eat':
        for sgn in (-1, 1):
            hx = CX + sgn*34; hy = CY-8
            d.ellipse([hx-16, hy-14, hx+16, hy+14], fill=C_HAND)
        d.ellipse([CX-28, CY+8, CX+28, CY+32], fill=(210,160,110), outline=(160,110,60), width=2)
        d.ellipse([CX-28, CY+8, CX+28, CY+32], outline=(120,80,40), width=1)
    elif mode == 'jump':
        for sgn in (-1, 1):
            hx = CX + sgn*98; hy = CY-68
            d.ellipse([hx-10, hy, hx+10, hy+25], fill=C_HAND)
            d.line([CX+sgn*55, CY+18, hx, hy], fill=C_BODY_DK, width=9)
    elif mode == 'dance':
        for sgn in (-1, 1):
            hx = CX + sgn*82; hy = CY-50
            d.ellipse([hx-10, hy, hx+10, hy+25], fill=C_HAND)
            d.line([CX+sgn*55, CY+18, hx, hy], fill=C_BODY_DK, width=9)
    elif mode == 'shy':
        for sgn in (-1, 1):
            hx = CX + sgn*26; hy = CY-20
            d.ellipse([hx-18, hy-28, hx+18, hy+12], fill=C_HAND)
            d.line([CX+sgn*55, CY+18, hx, hy-2], fill=C_BODY_DK, width=9)
    elif mode == 'travel':
        d.ellipse([CX-78-10, CY+45, CX-78+10, CY+70], fill=C_HAND)
        d.line([CX-58, CY+28, CX-78, CY+45], fill=C_BODY_DK, width=9)
        bx, by = CX+62, CY+25
        d.rectangle([bx, by, bx+28, by+35], fill=(150,150,150), outline=(100,100,100), width=2)
        d.line([bx, by+17, bx+28, by+17], fill=(100,100,100), width=1)
        hx = bx+14
        d.line([hx, by, hx, by-18], fill=(100,100,100), width=2)
    elif mode == 'roll':
        for sgn in (-1, 1):
            hx = CX + sgn*88; hy = CY+0
            d.ellipse([hx-10, hy, hx+10, hy+25], fill=C_HAND)
            d.line([CX+sgn*55, CY+18, hx, hy], fill=C_BODY_DK, width=9)
    elif mode == 'beach':
        for sgn in (-1, 1):
            hx = CX + sgn*62; hy = CY+22
            d.ellipse([hx-12, hy, hx+12, hy+28], fill=C_HAND)
            d.line([CX+sgn*55, CY+14, hx, hy], fill=C_BODY_DK, width=9)
    elif mode == 'hang':
        d.ellipse([CX-18, CY-95, CX+18, CY-65], fill=C_HAND)
        d.line([CX-62, CY-85, CX-18, CY-65], fill=C_BODY_DK, width=9)
        d.line([CX+62, CY-85, CX+18, CY-65], fill=C_BODY_DK, width=9)


def draw_legs(d, mode):
    if mode == 'stand':
        for sgn in (-1, 1):
            fx = CX + sgn*36
            d.ellipse([fx-13, CY+62, fx+13, CY+88], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+62], fill=C_BODY_DK, width=11)
    elif mode == 'walk':
        d.ellipse([CX-52-13, CY+72, CX-52+13, CY+98], fill=C_FEET)
        d.line([CX-36, CY+56, CX-52, CY+72], fill=C_BODY_DK, width=11)
        d.ellipse([CX+36-13, CY+56, CX+36+13, CY+82], fill=C_FEET)
        d.line([CX+36, CY+56, CX+36, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'jump':
        for sgn in (-1, 1):
            fx = CX + sgn*72
            d.ellipse([fx-13, CY+62, fx+13, CY+88], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+62], fill=C_BODY_DK, width=11)
    elif mode == 'sleep':
        d.ellipse([CX-52-16, CY+52, CX-52+16, CY+78], fill=C_FEET)
        d.ellipse([CX+52-16, CY+52, CX+52+16, CY+78], fill=C_FEET)
    elif mode == 'roll':
        for sgn in (-1, 1):
            fx = CX + sgn*68
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'dance':
        for sgn in (-1, 1):
            fx = CX + sgn*62
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'beach':
        for sgn in (-1, 1):
            fx = CX + sgn*42
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'travel':
        for sgn in (-1, 1):
            fx = CX + sgn*36
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'hang':
        for sgn in (-1, 1):
            fx = CX + sgn*48
            d.ellipse([fx-13, CY-52, fx+13, CY-26], fill=C_FEET)
    elif mode == 'eat':
        for sgn in (-1, 1):
            fx = CX + sgn*36
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'shy':
        for sgn in (-1, 1):
            fx = CX + sgn*36
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'surprise':
        for sgn in (-1, 1):
            fx = CX + sgn*46
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'happy':
        for sgn in (-1, 1):
            fx = CX + sgn*36
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'wave':
        for sgn in (-1, 1):
            fx = CX + sgn*36
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'idle':
        for sgn in (-1, 1):
            fx = CX + sgn*36
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)
    elif mode == 'angry':
        for sgn in (-1, 1):
            fx = CX + sgn*36
            d.ellipse([fx-13, CY+56, fx+13, CY+82], fill=C_FEET)
            d.line([CX+sgn*36, CY+56, fx, CY+56], fill=C_BODY_DK, width=11)


def draw_tail(d, show=True):
    if not show:
        return
    # 白色蓬松圆尾巴，位于身体右侧，明显可见
    tx, ty = CX+52, CY+22
    d.ellipse([tx-18, ty-12, tx+18, ty+22], fill=C_TAIL, outline=C_TAIL_DK, width=1)
    for i in range(3):
        d.ellipse([tx-14+i*4, ty-10+i*3, tx+14-i*2, ty+14+i*2], fill=C_TAIL, outline=None)


def draw_extras(d, extras):
    for fn in extras:
        fn(d, CX, CY)


def draw_beach_extra(d, cx, cy):
    d.line([cx-130, cy+110, cx+130, cy+110], fill=C_BEACH_SND, width=4)
    for i in range(-2, 3):
        x = cx + i*50
        d.ellipse([x-8, cy+104, x+8, cy+118], fill=(190,160,130), outline=(160,130,100), width=1)


def draw_travel_extra(d, cx, cy):
    bx, by = cx+68, cy+8
    d.ellipse([bx, by, bx+40, by+52], fill=(180,140,90), outline=(130,90,50), width=2)
    d.line([bx+20, by, bx+20, cy-48], fill=(130,90,50), width=3)
    d.line([bx+20, cy-48, bx, cy-54], fill=(130,90,50), width=3)
    d.line([bx+20, cy-48, bx+40, cy-54], fill=(130,90,50), width=3)


def draw_hang_extra(d, cx, cy):
    d.line([cx, cy-210, cx, cy-80], fill=(150,100,50), width=4)
    d.ellipse([cx-12, cy-215, cx+12, cy-205], fill=(100,60,30))
    d.ellipse([cx-12, cy-215, cx+12, cy-205], outline=(70,40,20), width=2)


def draw_eat_extra(d, cx, cy):
    d.rectangle([cx-22, cy-18, cx+22, cy+18], fill=(220,180,140), outline=(180,130,80), width=2)
    d.line([cx, cy-18, cx, cy+18], fill=(180,130,80), width=2)
    d.ellipse([cx-22, cy-18, cx+22, cy+18], outline=(150,100,50), width=1)


# ---------- 主生成 ----------

POSES = {
    'idle':     dict(mouth='neutral', arm='down',   leg='stand', tail=True, extras=[]),
    'happy':    dict(mouth='smile',  arm='up',     leg='stand', tail=True, extras=[]),
    'love':     dict(mouth='smile',  arm='up',     leg='stand', tail=True, extras=[]),  # → praise 风格
    'angry':    dict(mouth='angry',  arm='angry',  leg='stand', tail=True, extras=[]),
    'surprise': dict(mouth='surprise', arm='up',   leg='stand', tail=True, extras=[]),
    'eat':      dict(mouth='eat',    arm='eat',    leg='stand', tail=True, extras=[draw_eat_extra]),
    'sleep':    dict(mouth='sleep',  arm='down',   leg='sleep', tail=False,extras=[]),
    'roll':     dict(mouth='roll',   arm='roll',   leg='roll',  tail=True, extras=[]),
    'hang':     dict(mouth='hang',   arm='hang',   leg='hang',  tail=False,extras=[draw_hang_extra]),
    'wave':     dict(mouth='wave',   arm='wave',   leg='stand', tail=True, extras=[]),
    'shy':      dict(mouth='shy',    arm='shy',    leg='stand', tail=True, extras=[]),
    'jump':     dict(mouth='jump',   arm='jump',   leg='jump',  tail=True, extras=[]),
    'dance':    dict(mouth='dance',  arm='dance',  leg='dance', tail=True, extras=[]),
    'beach':    dict(mouth='beach',  arm='beach',  leg='beach', tail=True, extras=[draw_beach_extra]),
    'travel':   dict(mouth='travel', arm='travel', leg='travel',tail=True, extras=[draw_travel_extra]),
    'walk':     dict(mouth='walk',   arm='down',   leg='walk',  tail=True, extras=[]),
}


def gen(pose, p):
    img = Image.new('RGBA', (W, H), (0,0,0,0))
    bg  = Image.new('RGB',  (W, H), BG)
    img.paste(bg, (0,0))
    d = ImageDraw.Draw(img)

    draw_body(d)
    draw_head(d)
    draw_ears(d)
    draw_face(d, p['mouth'])
    draw_arms(d, p['arm'])
    draw_legs(d, p['leg'])
    draw_tail(d, p['tail'])
    draw_extras(d, p['extras'])

    path = os.path.join(SRC, f'bread537_{pose}.png')
    img.save(path, 'PNG')
    print(f"✓ bread537_{pose}.png  ({W}×{H})")


if __name__ == '__main__':
    print('生成 canonical 乌萨奇风格 bread537 精灵源图（基于官网参考图修正）...')
    for pose, params in POSES.items():
        gen(pose, params)
    print('完成。共 16 个。')
    print('下一步：cd pet && node process.js')
