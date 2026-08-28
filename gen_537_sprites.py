#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
537（烏薩奇兔）精靈生成器 — v2（AI 生成獨立動作版）

舊版（v1）從單張 537_source.png 以幾何變換（旋轉/縮放/著色）衍生 13 個姿態，
所有動作看起來幾乎一樣，缺乏獨立的肢體語言和表情。

新版（v2）參考起司/豹貓/阿比西尼亞三隻貓的設計模式，為每個動作生成獨立的
AI 插畫源圖（generated-images/537_*_new.jpg），再摳去純色洋紅背景，
產出 13 張透明 PNG 精靈圖到 pet/sprites/537/。

動作設計（含眼神根據情境調整）：
  idle     — 平視前方，黑色圓點眼+小白點高光，平靜安詳，舌頭微吐
  happy    — 雙手高舉，眼睛放大高光點變大，眉毛上揚，興奮
  love     — 雙手比愛心，眼睛變成黑色愛心形，夢幻迷濛
  angry    — 雙手叉腰鼓腮，眼睛眯成怒目倒八字，額頭冒青筋
  surprise — 身體後仰耳朵豎直，眼睛變大圓瞳孔縮小，嘴巴O型
  eat      — 雙手抱食物碗，眼睛向下看碗微眯享受，嘴巴在嚼
  sleep    — 蜷縮成球，眼睛閉合為弧線（⌒⌒），安詳睡容
  roll     — 身體傾斜翻滾，眼睛變成暈眩的××，舌頭吐出
  hang     — 倒掛身體倒過來，眼睛朝上看微暈無奈
  wave     — 單手揮手，眼神看觀眾，一隻眼眨眼調皮
  shy      — 雙手捂臉身體微縮，眼神向下避開視線，臉頰超紅
  jump     — 雙手雙腳張開跳躍，眼睛圓睜看上方興奮閃亮
  dance    — 動態扭腰跳舞，眼神靈動帶星星高光，開心咧嘴
"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from collections import deque
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'generated-images')
OUT = os.path.join(ROOT, 'pet', 'sprites', '537')
SHEET_DIR = os.path.join(ROOT, 'review_contact_sheets')
CANVAS = (1024, 921)
BOTTOM_MARGIN = 24
POSES = ['idle', 'happy', 'love', 'angry', 'surprise', 'eat', 'sleep', 'roll',
         'hang', 'wave', 'shy', 'jump', 'dance']

# 每個動作的垂直偏移（hang 倒掛需要上移，jump 跳躍需要上移）
POSE_DY = {'hang': -46, 'jump': -22}


def sample_bg(im):
    """從四角採樣背景色（中位數），抗水印/噪點"""
    w, h = im.size
    px = im.load()
    rs, gs, bs = [], [], []
    patches = [(20, 20), (w - 36, 20), (20, h - 36), (w - 36, h - 36)]
    for cx, cy in patches:
        for y in range(cy, min(cy + 16, h)):
            for x in range(cx, min(cx + 16, w)):
                r, g, b = px[x, y][:3]
                rs.append(r); gs.append(g); bs.append(b)
    rs.sort(); gs.sort(); bs.sort()
    n = len(rs)
    med = lambda a: a[n // 2] if n % 2 else (a[n // 2 - 1] + a[n // 2]) // 2
    return med(rs), med(gs), med(bs)


def color_dist2(r1, g1, b1, r2, g2, b2):
    dr, dg, db = r1 - r2, g1 - g2, b1 - b2
    return dr * dr + dg * dg + db * db


def keep_largest_component(alpha_ch, w, h):
    """只保留 alpha 通道中最大的連通域（角色本體），去除浮水印等雜質。
    使用 1px 腐蝕切斷薄弱連接，再找最大連通域，最後膨脹回原邊界。"""
    # 輕度腐蝕 1px，切斷水印與本體間的 1px 半透明連接
    eroded = alpha_ch.point(lambda v: 255 if v > 80 else 0)
    eroded = eroded.filter(ImageFilter.MinFilter(3))

    px = eroded.load()
    mask = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            if px[x, y] > 0:
                mask[y * w + x] = 1

    visited = bytearray(w * h)
    best_start = None
    best_count = 0
    for sy in range(h):
        for sx in range(w):
            idx = sy * w + sx
            if mask[idx] and not visited[idx]:
                q = deque([(sx, sy)])
                visited[idx] = 1
                count = 0
                while q:
                    x, y = q.popleft()
                    count += 1
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            ni = ny * w + nx
                            if not visited[ni] and mask[ni]:
                                visited[ni] = 1
                                q.append((nx, ny))
                if count > best_count:
                    best_count = count
                    best_start = (sx, sy)

    if not best_start:
        return Image.new('L', (w, h), 0)

    # 在腐蝕後的遮罩上標記最大連通域
    seed = Image.new('L', (w, h), 0)
    spx = seed.load()
    q = deque([best_start])
    visited2 = bytearray(w * h)
    visited2[best_start[1] * w + best_start[0]] = 1
    spx[best_start[0], best_start[1]] = 255
    while q:
        x, y = q.popleft()
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                ni = ny * w + nx
                if not visited2[ni] and mask[ni]:
                    visited2[ni] = 1
                    spx[nx, ny] = 255
                    q.append((nx, ny))

    # 膨脹 1px 回原始邊界，與原 alpha 取交集
    seed = seed.filter(ImageFilter.MaxFilter(3))
    result = ImageChops.lighter(seed, Image.new('L', (w, h), 0))
    orig_mask = alpha_ch.point(lambda v: 255 if v > 30 else 0)
    result = ImageChops.darker(result, orig_mask)
    return result


def cutout(src_path):
    """摳圖：純色洋紅背景 → 透明 RGBA，去除浮水印，外擴保留描邊"""
    im = Image.open(src_path).convert('RGBA')
    w, h = im.size
    px = im.load()

    br, bg, bb = sample_bg(im)
    TOL = 60 * 60 * 3

    # 預處理：將邊框區域（4%）強制設為背景色，消除角落浮水印
    bw = max(20, int(w * 0.04))
    bh = max(20, int(h * 0.04))
    for y in range(h):
        for x in range(w):
            if x < bw or x >= w - bw or y < bh or y >= h - bh:
                px[x, y] = (br, bg, bb, 255)

    bg_like = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if color_dist2(r, g, b, br, bg, bb) <= TOL:
                bg_like[y * w + x] = 1

    visited = bytearray(w * h)
    q = deque()
    for y in range(h):
        for x in range(w):
            if x != 0 and x != w - 1 and y != 0 and y != h - 1:
                continue
            idx = y * w + x
            if bg_like[idx] and not visited[idx]:
                visited[idx] = 1
                q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (px[x, y][0], px[x, y][1], px[x, y][2], 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                ni = ny * w + nx
                if not visited[ni] and bg_like[ni]:
                    visited[ni] = 1
                    q.append((nx, ny))

    # 注意：不執行「填補封閉洞」— 否則會誤刪被身體包圍的粉色腮紅/耳朵內側
    # BFS 從邊緣出發只移除外部背景，身體內部的粉色細節會保留

    # 只保留最大連通域（角色本體），去除殘留浮水印文字
    alpha = im.getchannel('A')
    alpha = keep_largest_component(alpha, w, h)
    alpha = alpha.filter(ImageFilter.MaxFilter(5))
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.8))
    # 清除高斯模糊產生的極微弱殘影（alpha < 10 → 0）
    alpha = alpha.point(lambda v: 0 if v < 10 else v)
    im.putalpha(alpha)

    bbox = alpha.getbbox()
    if bbox:
        im = im.crop(bbox)
    return im


def match_scale(base, ref_path):
    """縮放到與參考精靈本體相近的高度"""
    ref = Image.open(ref_path)
    rb = ref.getchannel('A').getbbox()
    target_h = rb[3] - rb[1] if rb else 600
    s = target_h / base.height
    return base.resize((max(1, int(base.width * s)), max(1, int(base.height * s))),
                       Image.LANCZOS)


def clear_ghost_rgb(im):
    """清除 alpha=0 像素的殘留 RGB 值（幽靈像素），防止浮水印 RGB 數據殘留"""
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0 and (r or g or b):
                px[x, y] = (0, 0, 0, 0)
    return im


def place(pose, dy=0):
    c = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    x = (CANVAS[0] - pose.width) // 2
    y = CANVAS[1] - BOTTOM_MARGIN - pose.height + dy
    c.paste(pose, (x, y), pose)
    c = clear_ghost_rgb(c)
    return c


def make_contact_sheet():
    """生成總覽圖"""
    cols, cell_w, cell_h, pad = 5, 205, 190, 10
    rows = (len(POSES) + cols - 1) // cols
    sheet = Image.new('RGB',
                      (cols * (cell_w + pad) + pad, rows * (cell_h + 26 + pad) + pad),
                      (255, 240, 246))
    d = ImageDraw.Draw(sheet)
    for i, name in enumerate(POSES):
        cx = pad + (i % cols) * (cell_w + pad)
        cy = pad + (i // cols) * (cell_h + 26 + pad)
        p = os.path.join(OUT, f'{name}.png')
        if os.path.exists(p):
            thumb = Image.open(p).resize((cell_w, cell_h), Image.LANCZOS)
            sheet.paste(thumb, (cx, cy), thumb)
        d.text((cx + cell_w // 2 - 20, cy + cell_h + 5), name, fill=(120, 60, 90))
    sheet_path = os.path.join(SHEET_DIR, '537_poses.png')
    sheet.save(sheet_path)
    print('總覽圖:', sheet_path)


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(SHEET_DIR, exist_ok=True)
    ref = os.path.join(ROOT, 'pet', 'sprites', 'cheese', 'idle.png')

    for name in POSES:
        for ext in ('.jpg', '.png'):
            src = os.path.join(SRC, f'537_{name}_new{ext}')
            if os.path.exists(src):
                break
        else:
            print(f'  ✗ {name}: 來源圖片不存在')
            continue

        base = cutout(src)
        print(f'  摳圖完成: {name} ({base.size})')

        base = match_scale(base, ref)
        print(f'  對齊比例: {name} ({base.size})')

        img = place(base, dy=POSE_DY.get(name, 0))
        img.save(os.path.join(OUT, f'{name}.png'))
        print(f'  ✓ {name}.png')

    make_contact_sheet()


if __name__ == '__main__':
    main()
