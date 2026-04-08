"""
PWA 아이콘 생성 스크립트
frontend/public 폴더에서 실행
"""
try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    import subprocess
    subprocess.run(["pip", "install", "Pillow", "--break-system-packages"])
    from PIL import Image, ImageDraw, ImageFont

def create_icon(size):
    img = Image.new("RGB", (size, size), color="#007aff")
    draw = ImageDraw.Draw(img)

    # 텍스트 "M" 중앙에 그리기
    font_size = int(size * 0.5)
    try:
        font = ImageFont.truetype("arial.ttf", font_size)
    except:
        font = ImageFont.load_default()

    text = "M"
    bbox = draw.textbbox((0, 0), text, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    x = (size - text_w) // 2
    y = (size - text_h) // 2 - bbox[1]

    draw.text((x, y), text, fill="white", font=font)
    return img

# 192x192
icon192 = create_icon(192)
icon192.save("icon-192.png")
print("✅ icon-192.png 생성 완료")

# 512x512
icon512 = create_icon(512)
icon512.save("icon-512.png")
print("✅ icon-512.png 생성 완료")