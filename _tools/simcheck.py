#!/usr/bin/env python3
"""發文前原創性檢查：文章與每一份來源文字的相似度（字元 n-gram 重疊比例）。

用法：
  python3 _tools/simcheck.py <文章.md> <來源資料夾或檔案...> [--n 8] [--limit 10]
  python3 _tools/simcheck.py --phrases <文章.md> [--k 12]   # 取出特徵句，供網路搜尋比對

相似度 = 文章的 n 字片段中，也出現在該來源的比例（以單一來源計，取最大值）。
比對前會移除：front matter 以外的 Liquid／HTML 標籤、網址、參考資料清單與「論文資訊」
區塊（書目必須照原文引用），以及空白與標點。中文以 8 字為一片段，英文以 5 個字為一片段。
"""
import re, sys, os, glob, argparse

PUNCT = re.compile(r"[\s　-〿＀-￯!-/:-@\[-`{-~、，。：；！？「」『』（）《》〈〉…—–·・▪️✅⚠️🔍]+")

def clean_post(raw):
    m = re.match(r"^---\n(.*?)\n---\n", raw, re.S)
    fm, body = (m.group(1), raw[m.end():]) if m else ("", raw)
    keep = []
    for line in fm.splitlines():
        if line.startswith(("title:", "summary:")):
            keep.append(line.split(":", 1)[1])
    body = re.split(r"<h3>參考資料</h3>|## 論文資訊", body)[0] + (
        body.split("## 研究在問什麼？", 1)[1] if "## 研究在問什麼？" in body else "")
    body = re.sub(r"\{%.*?%\}|\{\{.*?\}\}", " ", body)
    body = re.sub(r"<[^>]+>", " ", body)
    body = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", body)
    body = re.sub(r"https?://\S+|doi:\S+", " ", body)
    return "\n".join(keep) + "\n" + body

def units(text):
    """把文字切成比對單位：中文逐字、英文逐字詞。"""
    out = []
    for tok in re.findall(r"[一-鿿]|[A-Za-z][A-Za-z\-']*|\d+(?:\.\d+)?", text):
        out.append(tok.lower())
    return out

def shingles(text, n_cjk=8, n_lat=5):
    u = units(text); s = set()
    for i in range(len(u)):
        cjk = "一" <= u[i][0] <= "鿿"
        n = n_cjk if cjk else n_lat
        if i + n <= len(u): s.add(tuple(u[i:i + n]))
    return s

def runs(a_units, src_set, n):
    """找出文章中連續與來源相同的片段，方便人工檢視。"""
    hits, i, out = [False] * len(a_units), 0, []
    for i in range(len(a_units) - n + 1):
        if tuple(a_units[i:i + n]) in src_set:
            for j in range(i, i + n): hits[j] = True
    i = 0
    while i < len(hits):
        if hits[i]:
            j = i
            while j < len(hits) and hits[j]: j += 1
            out.append("".join(a_units[i:j]) if all("一" <= x[0] <= "鿿" for x in a_units[i:j]) else " ".join(a_units[i:j]))
            i = j
        else: i += 1
    return sorted(out, key=len, reverse=True)

def phrases(text, k):
    sents = [s.strip() for s in re.split(r"[。！？\n]", text) if 18 <= len(re.sub(PUNCT, "", s)) <= 60]
    sents = [s for s in sents if not re.search(r"這不是診斷工具|效果因人而異|請與您的醫師討論|全螢幕開啟", s)]
    sents.sort(key=lambda s: -len(set(s)))
    step = max(1, len(sents) // k)
    return sents[::step][:k]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("post"); ap.add_argument("sources", nargs="*")
    ap.add_argument("--n", type=int, default=8); ap.add_argument("--limit", type=float, default=10)
    ap.add_argument("--phrases", action="store_true"); ap.add_argument("--k", type=int, default=12)
    a = ap.parse_args()
    post = clean_post(open(a.post, encoding="utf-8").read())
    if a.phrases:
        for p in phrases(post, a.k): print(p)
        return
    P = shingles(post, a.n); pu = units(post)
    files = []
    for s in a.sources: files += sorted(glob.glob(os.path.join(s, "*"))) if os.path.isdir(s) else [s]
    worst, rows = 0, []
    for f in files:
        S = shingles(open(f, encoding="utf-8", errors="ignore").read(), a.n)
        sim = 100 * len(P & S) / max(1, len(P)); worst = max(worst, sim)
        rows.append((sim, f, runs(pu, S, a.n)[:3]))
    for sim, f, r in sorted(rows, reverse=True):
        print(f"{sim:5.1f}%  {os.path.basename(f)}" + (f"  最長重疊：{' ｜ '.join(r)}" if r else ""))
    print(f"文章片段數 {len(P)}；與單一來源相似度最高 {worst:.1f}% → {'通過' if worst <= a.limit else '超過門檻，需改寫'}（門檻 {a.limit}%）")
    sys.exit(0 if worst <= a.limit else 1)

if __name__ == "__main__": main()
