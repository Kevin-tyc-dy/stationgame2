# -*- coding: utf-8 -*-
"""把 Azure 語音工作室（Audio Content Creation）匯出的音檔，照清單改名放進 voice 資料夾。

用法：python3 開發資料/匯入Azure語音.py 匯出資料夾或zip [...]
需要 ffmpeg。每個匯出檔名像 upload-xxxx-0001.mp3；同一份腳本的音檔依編號排序，
再對照 開發資料/azure-order.json 裡該腳本的檔名順序。
會剪掉頭尾靜音、轉成單聲道 48kbps，輸出到 voice/。
"""
import json, os, re, subprocess, sys, tempfile, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER = json.load(open(os.path.join(ROOT, "開發資料", "azure-order.json"), encoding="utf-8"))
OUT = os.path.join(ROOT, "voice")


def collect(paths, tmp):
    found = []
    for p in paths:
        if zipfile.is_zipfile(p):
            d = tempfile.mkdtemp(dir=tmp)
            with zipfile.ZipFile(p) as z:
                for n in z.namelist():
                    if n.lower().endswith(".mp3") and ".." not in n and not n.startswith("/"):
                        z.extract(n, d)
            p = d
        for dp, _, fs in os.walk(p):
            for f in fs:
                if f.lower().endswith(".mp3"):
                    found.append(os.path.join(dp, f))
    return found


def main():
    tmp = tempfile.mkdtemp()
    groups = {}
    for f in collect(sys.argv[1:], tmp):
        m = re.match(r"(.+)-(\d{4})\.mp3$", os.path.basename(f), re.I)
        if m:
            groups.setdefault(m.group(1), []).append((int(m.group(2)), f))
    os.makedirs(OUT, exist_ok=True)
    used = set()
    for key, items in groups.items():
        items.sort()
        names = next((v for k, v in ORDER.items() if k not in used and len(v) == len(items)), None)
        if not names:
            print("找不到對應的清單：", key, len(items), "個音檔")
            continue
        used.add(next(k for k, v in ORDER.items() if v is names))
        for (_, src), name in zip(items, names):
            dst = os.path.join(OUT, name)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-af",
                            "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,"
                            "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.15,areverse",
                            "-ac", "1", "-b:a", "48k", dst], check=True)
        print(key, "→", len(items), "個音檔")


if __name__ == "__main__":
    main()
