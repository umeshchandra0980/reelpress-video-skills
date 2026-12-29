#!/usr/bin/env python3
"""
Stage 2 + 3 + 4 of D:/reel-skills:
  - faster-whisper word-level transcription (HF cache strictly on D:/hf-cache)
  - OpenCV 4.11 face-tracked 9:16 crop center per segment (smooth, never cuts off speaker)
  - Sentence-safe peak-cut plan anchored to video-remake's study.json
  - Keyword -> color emoji suggestions (zero API keys needed)
"""
import json
import os
import re
import sys
from pathlib import Path

os.environ.setdefault("HF_HOME", r"D:\hf-cache")
os.environ.setdefault("TMP", r"D:\reel-skills\work\tmp")
os.environ.setdefault("TEMP", r"D:\reel-skills\work\tmp")

import cv2
from faster_whisper import WhisperModel

EMOJI_RULES = [
    (r"\b(money|cash|dollar|rich|paid|price|cost|free|salary|profit|earn|buy)\b", "💰"),
    (r"\b(fire|hot|crazy|insane|viral|boom|lit|best|amazing|wow|perfect)\b", "🔥"),
    (r"\b(stop|wait|warning|never|mistake|bad|worst|danger|wrong|no|dont|don't)\b", "⚠️"),
    (r"\b(fast|quick|speed|run|now|instant|seconds|time|clock|hurry)\b", "⚡"),
    (r"\b(idea|think|brain|smart|learn|secret|tip|hack|know|mind|trick)\b", "💡"),
    (r"\b(video|edit|camera|film|shoot|reel|youtube|shorts|tiktok|clip|cut)\b", "🎬"),
    (r"\b(ai|robot|agent|code|app|tech|phone|laptop|tool|software|bot)\b", "🤖"),
    (r"\b(love|heart|like|happy|smile|good|great|win|yes|yeah)\b", "🚀"),
    (r"\b(world|global|globe|earth|map|country|india|travel|everywhere)\b", "🌍"),
    (r"\b(music|song|beat|audio|sound|voice|listen|hear)\b", "🎵"),
    (r"\b(check|done|right|true|exact|proof|verified|work|works)\b", "✅"),
    (r"\b(goal|target|focus|top|first|one|100|peak|growth|up)\b", "🎯"),
]


def pick_emoji(text: str) -> str:
    low = text.lower()
    for pattern, emoji in EMOJI_RULES:
        if re.search(pattern, low):
            return emoji
    return ""


def detect_face_center_x(video_path: str, start_s: float, end_s: float) -> float:
    """Returns normalized horizontal center [0.0..1.0] for the speaker's face."""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return 0.5
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    width = cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 1920.0
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    centers = []
    # Sample ~6 evenly spaced frames across the segment.
    step = max(0.25, (end_s - start_s) / 6.0)
    t = start_s + 0.1
    while t < end_s:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(t * fps))
        ok, frame = cap.read()
        if ok and frame is not None:
            small_w = 480
            scale = small_w / frame.shape[1]
            small = cv2.resize(frame, (small_w, int(frame.shape[0] * scale)))
            gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
            faces = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(36, 36))
            if len(faces) > 0:
                # Pick largest face (primary speaker).
                x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
                centers.append((x + w / 2.0) / small_w)
        t += step
    cap.release()
    if not centers:
        return 0.5
    centers.sort()
    median = centers[len(centers) // 2]
    # Clamp so crop never exceeds frame bounds when 9:16 is taken from 16:9.
    return max(0.18, min(0.82, float(median)))


def main():
    if len(sys.argv) < 3:
        print("Usage: transcribe_and_reframe.py <study.json> <out_dir> [max_seconds]", file=sys.stderr)
        sys.exit(2)

    study_path = Path(sys.argv[1]).resolve()
    out_dir = Path(sys.argv[2]).resolve()
    max_seconds = float(sys.argv[3]) if len(sys.argv) >= 4 else 28.0
    out_dir.mkdir(parents=True, exist_ok=True)
    Path(r"D:\reel-skills\work\tmp").mkdir(parents=True, exist_ok=True)

    study = json.loads(study_path.read_text(encoding="utf-8"))
    video_path = study["file"]
    duration = float(study["duration"])
    hits = study.get("sound", {}).get("hits", [])
    cuts = [float(c["at"]) for c in study.get("picture", {}).get("cuts", [])]

    print(f"[transcribe] Loading faster-whisper (base, cache={os.environ['HF_HOME']})...")
    model = WhisperModel("base", device="cpu", compute_type="int8", download_root=os.environ["HF_HOME"])
    segments_gen, info = model.transcribe(video_path, word_timestamps=True, vad_filter=True)

    raw_segments = []
    all_words = []
    for seg in segments_gen:
        words = []
        for w in (seg.words or []):
            token = w.word.strip()
            if not token:
                continue
            item = {"text": token, "start": round(float(w.start), 3), "end": round(float(w.end), 3)}
            words.append(item)
            all_words.append(item)
        raw_segments.append({
            "start": round(float(seg.start), 3),
            "end": round(float(seg.end), 3),
            "text": seg.text.strip(),
            "words": words,
        })

    print(f"[transcribe] Language={info.language} ({info.language_probability:.2f}), segments={len(raw_segments)}, words={len(all_words)}")

    # Score each spoken sentence/segment by audio peak energy inside it so we cut cleanly on sentence boundaries!
    def peak_score(a: float, b: float) -> float:
        vals = [float(h.get("strength", 0)) for h in hits if a <= float(h.get("at", -1)) <= b]
        return round(max(vals) if vals else 0.0, 3)

    # Pick clean sentence-safe segments up to max_seconds (keep opening sentence as hook if near start, else best high-energy start).
    scored = []
    for idx, seg in enumerate(raw_segments):
        s_len = seg["end"] - seg["start"]
        if s_len < 0.8:
            continue
        score = peak_score(seg["start"], seg["end"]) + (0.25 if idx == 0 else 0.0) + (0.1 if any(abs(seg["start"] - c) < 1.2 for c in cuts) else 0.0)
        scored.append({**seg, "len": round(s_len, 3), "score": round(score, 3), "orig_idx": idx})

    if not scored:
        # Fallback if video has no detected speech (music-only/noisy).
        chosen = [{"start": 4.62, "end": min(duration, 4.62 + max_seconds), "len": min(max_seconds, duration - 4.62), "text": "", "words": [], "score": 1.0}]
    else:
        # Keep the first clear spoken segment as hook, then best scored segments chronologically.
        hook = scored[0]
        rest = sorted(scored[1:], key=lambda x: x["score"], reverse=True)
        picked = [hook]
        total = hook["len"]
        for cand in rest:
            if total >= max_seconds - 0.5:
                break
            if total + cand["len"] <= max_seconds + 2.5:
                picked.append(cand)
                total += cand["len"]
        picked.sort(key=lambda x: x["start"])
        chosen = picked

    # Run OpenCV face tracking for each chosen clip.
    print(f"[reframe] Tracking speaker face across {len(chosen)} segment(s) with OpenCV {cv2.__version__}...")
    clips = []
    out_cursor = 0.0
    captions = []
    emoji_pops = []

    for i, c in enumerate(chosen):
        face_x = detect_face_center_x(video_path, c["start"], c["end"])
        clip_len = round(c["end"] - c["start"], 3)
        zoom = 1.12 if i % 2 == 1 else 1.0
        clips.append({
            "index": i,
            "src_start": c["start"],
            "src_end": c["end"],
            "out_start": round(out_cursor, 3),
            "out_end": round(out_cursor + clip_len, 3),
            "duration": clip_len,
            "face_x": round(face_x, 3),
            "zoom": zoom,
            "text": c["text"],
            "score": c["score"],
        })

        # Remap word timings onto the new edited timeline & group into crisp 3-word karaoke cues.
        remapped = []
        for w in c["words"]:
            ws = max(0.0, w["start"] - c["start"])
            we = min(clip_len, w["end"] - c["start"])
            if we <= ws:
                we = min(clip_len, ws + 0.15)
            remapped.append({"text": w["text"], "start": round(out_cursor + ws, 3), "end": round(out_cursor + we, 3)})

        for j in range(0, len(remapped), 3):
            group = remapped[j : j + 3]
            if not group:
                continue
            phrase = " ".join(w["text"] for w in group)
            emoji = pick_emoji(phrase)
            cue = {
                "start": group[0]["start"],
                "end": group[-1]["end"],
                "words": group,
                "text": phrase,
                "emoji": emoji,
            }
            captions.append(cue)
            if emoji and (len(emoji_pops) == 0 or cue["start"] - emoji_pops[-1]["start"] >= 2.2):
                emoji_pops.append({"start": cue["start"], "end": min(round(out_cursor + clip_len, 3), round(cue["start"] + 1.5, 3)), "emoji": emoji, "label": group[0]["text"].strip(".,!?")})

        out_cursor += clip_len

    # Derive a punchy 2-4 word hook title from the opening cue.
    hook_words = (captions[0]["text"] if captions else "WATCH THIS").replace(",", "").replace(".", "").split()[:4]
    hook_title = " ".join(hook_words).upper()

    result = {
        "source": video_path,
        "language": info.language,
        "language_probability": round(float(info.language_probability), 3),
        "total_duration": round(out_cursor, 3),
        "hook_title": hook_title,
        "clips": clips,
        "captions": captions,
        "emoji_pops": emoji_pops,
        "raw_segments": raw_segments,
    }
    plan_file = out_dir / "reel-data.json"
    plan_file.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[done] Wrote {plan_file} ({len(clips)} clips, {len(captions)} caption cues, {len(emoji_pops)} emoji pops, total={out_cursor:.2f}s)")


if __name__ == "__main__":
    main()
