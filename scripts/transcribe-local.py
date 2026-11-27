# -*- coding: utf-8 -*-
"""
本地长音频转写 —— 不联网、不花钱、不上传录音。

用法：
  py -B scripts/transcribe-local.py 录音/床上1.m4a 录音/床上2.m4a --out 转写/床上.md

  # 先只转前 60 秒，听听质量够不够（省时间）
  py -B scripts/transcribe-local.py 录音/床上1.m4a --limit 60

依赖：
  pip install faster-whisper
  外加一个 ffmpeg（在 PATH 里，或用 --ffmpeg 指路径）

多个文件视为「同一次盘点的续录」：时间戳全局累加，第 2 段接在第 1 段之后。
这样条目里的 `[分:秒]` 仍然唯一，能回查到是哪段录音的哪一秒。

输出格式（和界面上「粘文字」那一栏吃的格式一致）：
  [分:秒.毫秒,分:秒.毫秒,说话人] 文本
"""
import argparse
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path


def find_bin(name, given):
    if given:
        return given
    p = shutil.which(name)
    if not p:
        raise SystemExit(f"找不到 {name}，装一个或者用 --{name} 指路径")
    return p


def dur(ffprobe, path):
    out = subprocess.check_output(
        [ffprobe, "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(path)], text=True)
    return float(out.strip())


def to_array(ffmpeg, src, limit):
    """ffmpeg 直接吐 16k 单声道 float32 PCM，不落盘。

    传 numpy 数组而不是文件路径给 faster-whisper：不同版本对 decode_audio
    的参数签名改过，走数组就不会撞上那一层。
    """
    import numpy as np
    cmd = [ffmpeg, "-v", "error", "-i", str(src),
           "-ar", "16000", "-ac", "1", "-f", "f32le", "-acodec", "pcm_f32le"]
    if limit:
        cmd += ["-t", str(limit)]
    cmd += ["pipe:1"]
    return np.frombuffer(subprocess.check_output(cmd), dtype="<f4")


def fmt(sec):
    m = int(sec // 60)
    return f"{m}:{sec - m * 60:.3f}"


def merge(segs, max_len=30.0):
    """whisper 的碎段并到 ~30 秒一段，太碎的话粘进页面里不好读。"""
    out, cur = [], None
    for s, e, text in segs:
        text = text.strip()
        if not text:
            continue
        if cur and (e - cur[0]) <= max_len:
            cur[1] = e
            cur[2] += " " + text
        else:
            if cur:
                out.append(cur)
            cur = [s, e, text]
    if cur:
        out.append(cur)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio", nargs="+", help="音频文件路径")
    ap.add_argument("--limit", type=int, default=0, help="只转前 N 秒，用来验质量")
    ap.add_argument("--model", default="small", help="tiny / base / small / medium / large-v3")
    ap.add_argument("--merge", type=float, default=30.0, help="碎段合并的目标长度（秒）")
    ap.add_argument("--out", default="", help="输出 md 路径；不填只打印到屏幕")
    ap.add_argument("--title", default="", help="输出的标题")
    ap.add_argument("--date", default="", help="录制日期，默认今天")
    ap.add_argument("--ffmpeg", default="", help="ffmpeg 路径（默认从 PATH 里找）")
    ap.add_argument("--ffprobe", default="", help="ffprobe 路径（默认从 PATH 里找）")
    a = ap.parse_args()

    ffmpeg = find_bin("ffmpeg", a.ffmpeg)
    ffprobe = find_bin("ffprobe", a.ffprobe)

    from faster_whisper import WhisperModel
    print(f"[asr] 载入模型 {a.model} …", flush=True)
    model = WhisperModel(a.model, device="cpu", compute_type="int8")

    offset, lines = 0.0, []
    for i, rel in enumerate(a.audio, 1):
        src = Path(rel)
        if not src.exists():
            raise SystemExit(f"找不到：{src}")
        total = dur(ffprobe, src)
        print(f"[asr] {i}/{len(a.audio)} {src.name}  {total:.1f}s  →  全局 {fmt(offset)}", flush=True)
        audio = to_array(ffmpeg, src, a.limit)
        print(f"       PCM {len(audio)/16000:.1f}s，开始转写 …", flush=True)
        segs, info = model.transcribe(audio, vad_filter=True, beam_size=5, word_timestamps=False)
        raw = [(offset + s.start, offset + s.end, s.text) for s in segs]
        print(f"       语言={info.language}  碎段={len(raw)}", flush=True)
        for s, e, text in merge(raw, a.merge):
            lines.append(f"[{fmt(s)},{fmt(e)},0]  {text}")
        offset += (a.limit or total)

    body = "\n\n".join(lines)
    if not a.out:
        print("\n--- 转写结果 ---\n")
        print(body)
        return

    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    files = "\n".join(f"- 源文件：`{p}`（{dur(ffprobe, p) / 60:.2f} 分钟）" for p in a.audio)
    md = f"""# 转写原文 · {a.title or out.stem}

{files}
- 录制：{a.date or date.today().isoformat()}
- 转写：本机 faster-whisper-{a.model}（CPU / int8），未联网
- 说明：多个录音视为同一次盘点的续录，**时间戳全局累加**

格式：`[起始秒, 结束秒, 说话人] 文本`。

---

{body}
"""
    out.write_text(md, encoding="utf-8")
    print(f"\n[done] {out}  共 {len(lines)} 段", flush=True)


if __name__ == "__main__":
    sys.exit(main())
