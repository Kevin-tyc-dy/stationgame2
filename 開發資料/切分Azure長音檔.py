# -*- coding: utf-8 -*-
"""把 Azure 語音工作室「整份檔案一個音檔」匯出的長音檔，依句子間的長停頓切開，照清單命名放進 voice/。

用法：python3 開發資料/切分Azure長音檔.py 對照表.json 音檔或zip [...]
對照表.json：{"匯出音檔檔名（不含副檔名）": "腳本代號", ...}
腳本代號對應 開發資料/azure-chunks.json 裡的 {"代號": [[檔名, 台詞], ...]}。
需要 ffmpeg。每句之間在腳本裡放了 1.2 秒停頓；切點用 align() 依字數、句中標點和停頓長短一起比對挑出。
輸出：剪掉頭尾靜音，轉成單聲道 AAC 32kbps 的 .m4a（檔名照清單）。
"""
import json, math, os, re, subprocess, sys, tempfile, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHUNKS = json.load(open(os.path.join(ROOT, "開發資料", "azure-chunks.json"), encoding="utf-8"))
OUT = os.path.join(ROOT, "voice")
TRIM = ("silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,"
        "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.15,areverse")


TERM = "。？！"


def weight(text):
    # 估計朗讀長度：中文字、英數各算一單位，頓號、逗號另加停頓。
    return (sum(1 for c in text if re.match(r"[\u3400-\u9fffA-Za-z0-9]", c))
            + 1.5 * text.count("、") + 1.0 * sum(text.count(x) for x in "，：；"))


def duration(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                capture_output=True, text=True, check=True).stdout)


def silences(path, minimum=0.25):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", f"silencedetect=noise=-45dB:d={minimum}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    return list(zip(starts, ends))


def align(path, texts):
    """在長於 0.8 秒的靜音裡挑出句與句的切點。

    每句結尾有 1.2 秒停頓，但句中的「。？！」也會停 1 秒多，所以單看靜音長短會切錯。
    這裡用動態規劃同時比對三件事：每段長度和字數是否相稱、句中停頓數是否等於句中標點數、
    以句號問號結尾的句子後面是否有夠長的停頓。回傳 (切點, 每句誤差)。
    """
    n = len(texts)
    total = duration(path)
    found = silences(path)
    head = found[0][1] if found and found[0][0] <= 0.15 else 0.0
    tail = found[-1][0] if found and found[-1][1] >= total - 0.15 else total
    cands = [(s, e) for s, e in found if s > head + 0.05 and e < tail - 0.05 and e - s >= 0.8]
    m = len(cands)
    w = [weight(t) for t in texts]
    ends = [bool(re.search("[" + TERM + "][」』）)]*$", t.strip())) for t in texts]
    inner = [len(re.findall("[" + TERM + "]+", re.sub("[" + TERM + "」』）)]+$", "", t.strip()))) for t in texts]
    rate = ((tail - head) - sum(e - s for s, e in cands)) / sum(w)

    def cost(j0, j1, k):
        start = head if j0 < 0 else cands[j0][1]
        end = tail if j1 == m else cands[j1][0]
        inside = cands[j0 + 1:j1]
        speech = end - start - sum(e - s for s, e in inside)
        if speech <= 0.15:
            return math.inf
        expect = rate * w[k]
        c = ((speech - expect) / (0.35 + 0.12 * expect)) ** 2 + 4 * (len(inside) - inner[k]) ** 2
        c += sum(6 * (e - s - 1.6) for s, e in inside if e - s >= 1.9)
        if j1 < m and ends[k] and cands[j1][1] - cands[j1][0] < 1.9:
            c += 6 * (1.9 - (cands[j1][1] - cands[j1][0]))
        return c

    MAXIN = 8
    INF = math.inf
    dp = [[INF] * (m + 1) for _ in range(n)]
    back = [[None] * (m + 1) for _ in range(n)]
    for j in range(min(m, MAXIN + 1)):
        dp[0][j] = cost(-1, j, 0)
    for k in range(1, n):
        for j in range(k, m + 1):
            if k < n - 1 and j == m:
                continue
            for i in range(max(k - 1, j - MAXIN - 1), j):
                if dp[k - 1][i] == INF:
                    continue
                c = dp[k - 1][i] + cost(i, j, k)
                if c < dp[k][j]:
                    dp[k][j], back[k][j] = c, i
    if dp[n - 1][m] == INF:
        return None, None
    picks = [m]
    for k in range(n - 1, 0, -1):
        picks.append(back[k][picks[-1]])
    picks.reverse()
    errs, prev = [], -1
    for k, j in enumerate(picks):
        errs.append(cost(prev, j, k))
        prev = j
    return [(cands[j][0] + cands[j][1]) / 2 for j in picks[:-1]], errs


def split(path, key):
    rows = CHUNKS[key]
    cuts, errs = align(path, [t for _, t in rows])
    if not cuts:
        print("切不開：", key, os.path.basename(path))
        return 0
    for (name, text), e in zip(rows, errs):
        if e > 5:
            print("  請試聽：", name, text)
    bounds = [0.0] + cuts + [duration(path)]
    os.makedirs(OUT, exist_ok=True)
    for (name, _), a, b in zip(rows, bounds, bounds[1:]):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", path,
                        "-af", TRIM, "-ac", "1", "-c:a", "aac", "-b:a", "32k", os.path.join(OUT, name)], check=True)
    return len(rows)


def main():
    mapping = json.load(open(sys.argv[1], encoding="utf-8"))
    tmp = tempfile.mkdtemp()
    files = []
    for p in sys.argv[2:]:
        if zipfile.is_zipfile(p):
            with zipfile.ZipFile(p) as z:
                for n in z.namelist():
                    if n.lower().endswith((".mp3", ".wav")) and ".." not in n and not n.startswith("/"):
                        files.append(z.extract(n, tmp))
        else:
            files.append(p)
    done = 0
    for f in files:
        stem = os.path.splitext(os.path.basename(f))[0]
        key = mapping.get(stem)
        if key is None:
            print("對照表沒有這個音檔：", stem)
            continue
        n = split(f, key)
        print(stem, "→", key, n, "句")
        done += n
    print("共", done, "句")


if __name__ == "__main__":
    main()
