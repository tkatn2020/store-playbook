"""홈 화면 아이콘(PNG)을 표준 라이브러리만으로 그린다: 남색 바탕 + 황토색 폴더.
사용: python scripts/make-icons.py  (저장소 루트에서)
"""
import struct
import zlib
from pathlib import Path

NAVY = (0x1D, 0x2D, 0x63)
TAN = (0xD6, 0xA6, 0x79)
PAPER = (0xFA, 0xF8, 0xF4)


def draw(size):
    px = [[NAVY] * size for _ in range(size)]

    def rect(x0, y0, x1, y1, color, r=0.0):
        rr = r * size
        for y in range(int(y0 * size), int(y1 * size)):
            for x in range(int(x0 * size), int(x1 * size)):
                # 둥근 모서리
                cx = min(max(x, x0 * size + rr), x1 * size - rr)
                cy = min(max(y, y0 * size + rr), y1 * size - rr)
                if (x - cx) ** 2 + (y - cy) ** 2 <= rr ** 2 + 0.5:
                    px[y][x] = color

    rect(0.20, 0.28, 0.48, 0.40, TAN, 0.04)   # 폴더 귀
    rect(0.20, 0.33, 0.80, 0.74, TAN, 0.05)   # 폴더 몸통
    rect(0.28, 0.46, 0.72, 0.50, PAPER, 0.01)  # 글줄 1
    rect(0.28, 0.56, 0.60, 0.60, PAPER, 0.01)  # 글줄 2
    return px


def png(px):
    h, w = len(px), len(px[0])
    raw = b''.join(b'\x00' + bytes(c for p in row for c in p) for row in px)

    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)

    return (b'\x89PNG\r\n\x1a\n'
            + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 9))
            + chunk(b'IEND', b''))


out = Path('icons')
out.mkdir(exist_ok=True)
for name, size in [('icon-192.png', 192), ('icon-512.png', 512), ('apple-touch-icon.png', 180)]:
    (out / name).write_bytes(png(draw(size)))
    print(name, size)
