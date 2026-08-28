from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
import uuid
from pathlib import Path
from typing import Any


AUDIO_EXTS = {".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg", ".mp4"}


def main() -> int:
    parser = argparse.ArgumentParser(description="Local audio transcription helper.")
    parser.add_argument("source", help="Path to an audio or video file.")
    parser.add_argument("--output-dir", required=True, help="Directory for wav and transcript outputs.")
    parser.add_argument("--ffmpeg", default="", help="Path to ffmpeg.exe.")
    parser.add_argument("--engine", default=os.getenv("ASR_ENGINE", "whisper"))
    parser.add_argument("--model", default=os.getenv("ASR_MODEL", "base"))
    parser.add_argument("--device", default=os.getenv("ASR_DEVICE", "cpu"))
    args = parser.parse_args()

    try:
        result = transcribe_file(
            source=Path(args.source),
            output_dir=Path(args.output_dir),
            ffmpeg_path=Path(args.ffmpeg) if args.ffmpeg else None,
            engine=args.engine,
            model_name=args.model,
            device=args.device,
        )
    except Exception as exc:
        print(json.dumps({"status": "failed", "error": str(exc)}, ensure_ascii=True))
        return 1

    print(json.dumps(result, ensure_ascii=True))
    return 0


def transcribe_file(
    source: Path,
    output_dir: Path,
    ffmpeg_path: Path | None,
    engine: str,
    model_name: str,
    device: str,
) -> dict[str, Any]:
    source = source.resolve()
    if not source.exists():
        raise RuntimeError(f"录音文件不存在：{source}")
    suffix = source.suffix.lower()
    if suffix not in AUDIO_EXTS:
        raise RuntimeError(f"不支持的录音格式：{suffix}")

    output_dir.mkdir(parents=True, exist_ok=True)
    wav_dir = output_dir / "wav"
    transcript_dir = output_dir / "transcripts"
    wav_dir.mkdir(parents=True, exist_ok=True)
    transcript_dir.mkdir(parents=True, exist_ok=True)

    stem = safe_stem(source.stem)
    job_id = f"{time.strftime('%Y%m%d-%H%M%S')}_{uuid.uuid4().hex[:8]}_{stem}"
    wav_path = wav_dir / f"{job_id}.wav"
    transcript_txt_path = transcript_dir / f"{job_id}.txt"
    transcript_json_path = transcript_dir / f"{job_id}.json"

    ffmpeg = ffmpeg_path or find_ffmpeg()
    convert_to_wav(ffmpeg, source, wav_path)
    duration_seconds = probe_duration(ffmpeg, wav_path)
    engine = engine.strip().lower()
    diarization: dict[str, Any] | None = None
    if (
        engine == "funasr"
        and is_enabled(os.getenv("ASR_DIARIZATION_ENABLED", ""))
        and os.getenv("ASR_DIARIZATION_METHOD", "turns").strip().lower() == "funasr"
    ):
        text, raw, diarization = run_funasr_diarization(wav_path, device)
        model_name = os.getenv("ASR_FUNASR_MODEL", "iic/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-pytorch")
    elif engine == "funasr":
        text, raw = run_funasr(wav_path, model_name, device)
    elif engine in {"whisper", "faster-whisper"}:
        text, raw = run_faster_whisper(wav_path, model_name, device)
        engine = "faster-whisper"
    else:
        raise RuntimeError(f"不支持的 ASR 引擎：{engine}")
    if diarization is None and is_enabled(os.getenv("ASR_DIARIZATION_ENABLED", "")):
        method = os.getenv("ASR_DIARIZATION_METHOD", "turns").strip().lower()
        if method == "turns":
            segments = raw.get("segments") if isinstance(raw, dict) else None
            if not isinstance(segments, list) or not segments:
                raise RuntimeError("Speaker turn labeling requires timestamped transcript segments.")
            assign_turn_speakers_to_segments(segments)
            text = format_speaker_transcript(segments)
            diarization = {
                "engine": "turn-labeler",
                "model": "faster-whisper-segments",
                "speaker_count": count_segment_speakers(segments),
            }
            raw["diarization"] = diarization
        elif method == "funasr":
            text, raw, diarization = run_funasr_diarization(wav_path, device)
            engine = "funasr"
            model_name = os.getenv("ASR_FUNASR_MODEL", "iic/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-pytorch")
        elif method in {"pyannote", "pyannote.audio"}:
            if engine != "faster-whisper":
                raise RuntimeError("Pyannote diarization requires faster-whisper engine.")
            segments = raw.get("segments") if isinstance(raw, dict) else None
            if not isinstance(segments, list) or not segments:
                raise RuntimeError("Speaker diarization requires timestamped transcript segments.")
            diarization = run_speaker_diarization(wav_path, device)
            assign_speakers_to_segments(segments, diarization["turns"])
            text = format_speaker_transcript(segments)
            raw["diarization"] = diarization
        else:
            raise RuntimeError(
                f"Unsupported ASR_DIARIZATION_METHOD: {method}. "
                "Use pyannote for strict speaker diarization, or turns/funasr for legacy modes."
            )
    text = normalize_transcript_text(text)
    if not text:
        raise RuntimeError("转写完成但结果为空，请检查录音音量或格式。")

    transcript_txt_path.write_text(text, encoding="utf-8")
    transcript_json_path.write_text(
        json.dumps(
            {
                "source": str(source),
                "wav_path": str(wav_path),
                "duration_seconds": duration_seconds,
                "engine": engine,
                "model": model_name,
                "device": device,
                "text": text,
                "segments": raw.get("segments", []) if isinstance(raw, dict) else [],
                "speaker_count": count_segment_speakers(raw.get("segments", []) if isinstance(raw, dict) else []),
                "diarization": diarization or {},
                "raw": raw,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    return {
        "status": "completed",
        "filename": source.name,
        "text": text,
        "segments": raw.get("segments", []) if isinstance(raw, dict) else [],
        "speaker_count": count_segment_speakers(raw.get("segments", []) if isinstance(raw, dict) else []),
        "diarization_engine": (diarization or {}).get("engine", ""),
        "duration_seconds": duration_seconds,
        "engine": engine,
        "model": model_name,
        "device": device,
        "wav_path": str(wav_path),
        "transcript_path": str(transcript_txt_path),
        "transcript_json_path": str(transcript_json_path),
    }


def find_ffmpeg() -> Path:
    env_path = os.getenv("FFMPEG_PATH", "").strip()
    if env_path:
        path = Path(env_path)
        if path.exists():
            return path

    project_root = Path(__file__).resolve().parents[4]
    local_path = project_root / ".tools" / "bin" / "ffmpeg.exe"
    if local_path.exists():
        return local_path

    try:
        import imageio_ffmpeg

        return Path(imageio_ffmpeg.get_ffmpeg_exe())
    except Exception:
        pass

    raise RuntimeError("未找到 ffmpeg，请先安装 ffmpeg 或设置 FFMPEG_PATH。")


def convert_to_wav(ffmpeg: Path, source: Path, wav_path: Path) -> None:
    command = [
        str(ffmpeg),
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        str(source),
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "pcm_s16le",
        str(wav_path),
    ]
    completed = subprocess.run(command, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if completed.returncode != 0:
        detail = (completed.stderr or completed.stdout or "").strip()
        raise RuntimeError(f"ffmpeg 转码失败：{detail}")


def probe_duration(ffmpeg: Path, wav_path: Path) -> float:
    command = [str(ffmpeg), "-hide_banner", "-i", str(wav_path)]
    completed = subprocess.run(command, capture_output=True, text=True, encoding="utf-8", errors="replace")
    output = f"{completed.stderr}\n{completed.stdout}"
    match = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", output)
    if not match:
        return 0.0
    hours, minutes, seconds = match.groups()
    return round(int(hours) * 3600 + int(minutes) * 60 + float(seconds), 2)


def run_funasr(wav_path: Path, model_name: str, device: str) -> tuple[str, Any]:
    try:
        from funasr import AutoModel
    except Exception as exc:
        raise RuntimeError("未安装 FunASR，请先安装 funasr、modelscope、torch、torchaudio。") from exc

    model = AutoModel(model=model_name, device=device, disable_update=True)
    result = model.generate(input=str(wav_path), batch_size_s=60)
    return extract_text(result), result


def run_funasr_diarization(wav_path: Path, device: str) -> tuple[str, Any, dict[str, Any]]:
    try:
        from funasr import AutoModel
    except Exception as exc:
        raise RuntimeError("未安装 FunASR，请先安装 funasr、modelscope、torch、torchaudio。") from exc

    model_name = os.getenv("ASR_FUNASR_MODEL", "iic/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-pytorch")
    vad_model = os.getenv("ASR_FUNASR_VAD_MODEL", "fsmn-vad")
    punc_model = os.getenv("ASR_FUNASR_PUNC_MODEL", "ct-punc")
    spk_model = os.getenv("ASR_FUNASR_SPK_MODEL", "cam++")
    model = AutoModel(
        model=model_name,
        vad_model=vad_model,
        punc_model=punc_model,
        spk_model=spk_model,
        device=device,
        disable_update=True,
    )
    result = model.generate(input=str(wav_path), batch_size_s=60)
    segments = extract_funasr_speaker_segments(result)
    if not segments:
        raise RuntimeError("FunASR 说话人分离完成但未返回 sentence_info。")
    text = format_speaker_transcript(segments)
    diarization = {
        "engine": "funasr",
        "model": model_name,
        "vad_model": vad_model,
        "punc_model": punc_model,
        "spk_model": spk_model,
        "speaker_count": count_segment_speakers(segments),
    }
    raw = {"segments": segments, "diarization": diarization, "raw": result}
    return text, raw, diarization


def extract_funasr_speaker_segments(result: Any) -> list[dict[str, Any]]:
    items = result if isinstance(result, list) else [result]
    speaker_map: dict[str, str] = {}
    next_index = 1
    segments: list[dict[str, Any]] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        sentence_info = item.get("sentence_info") or []
        if not isinstance(sentence_info, list):
            continue
        for sentence in sentence_info:
            if not isinstance(sentence, dict):
                continue
            text = str(sentence.get("text") or "").strip()
            if not text:
                continue
            raw_speaker = str(sentence.get("spk") if sentence.get("spk") is not None else sentence.get("speaker") or "")
            if raw_speaker not in speaker_map:
                speaker_map[raw_speaker] = f"发言人{next_index}"
                next_index += 1
            segments.append(
                {
                    "start": normalize_funasr_time(sentence.get("start")),
                    "end": normalize_funasr_time(sentence.get("end")),
                    "speaker": speaker_map[raw_speaker],
                    "text": text,
                }
            )
    return segments


def normalize_funasr_time(value: Any) -> float:
    number = float(value or 0)
    if number > 1000:
        return round(number / 1000, 2)
    return round(number, 2)


def run_faster_whisper(wav_path: Path, model_name: str, device: str) -> tuple[str, Any]:
    try:
        from faster_whisper import WhisperModel
    except Exception as exc:
        raise RuntimeError("未安装 faster-whisper，请先安装 faster-whisper。") from exc

    compute_type = os.getenv("ASR_COMPUTE_TYPE", "int8")
    model = WhisperModel(model_name, device=device, compute_type=compute_type)
    segments, info = model.transcribe(
        str(wav_path),
        language=os.getenv("ASR_LANGUAGE", "zh"),
        vad_filter=True,
        beam_size=int(os.getenv("ASR_BEAM_SIZE", "1")),
    )
    rows: list[dict[str, Any]] = []
    lines: list[str] = []
    for segment in segments:
        text = segment.text.strip()
        if not text:
            continue
        rows.append({"start": round(segment.start, 2), "end": round(segment.end, 2), "text": text})
        lines.append(text)
    raw = {
        "language": getattr(info, "language", ""),
        "language_probability": getattr(info, "language_probability", 0),
        "duration": getattr(info, "duration", 0),
        "segments": rows,
    }
    return "\n".join(lines), raw


def is_enabled(value: str) -> bool:
    return value.strip().lower() in {"1", "true", "yes", "on"}


def run_speaker_diarization(wav_path: Path, device: str) -> dict[str, Any]:
    try:
        from pyannote.audio import Pipeline
    except Exception as exc:
        raise RuntimeError(
            "未安装 pyannote.audio，启用说话人分离前请先安装 pyannote.audio，并配置 Hugging Face token。"
        ) from exc

    model_name = os.getenv("ASR_DIARIZATION_MODEL", "pyannote/speaker-diarization-3.1")
    token = (
        os.getenv("ASR_DIARIZATION_TOKEN", "").strip()
        or os.getenv("HF_TOKEN", "").strip()
        or os.getenv("HUGGINGFACE_TOKEN", "").strip()
        or None
    )
    if not token:
        raise RuntimeError(
            "ASR_DIARIZATION_TOKEN is required for strict pyannote speaker diarization. "
            "Create a Hugging Face token, accept access to the pyannote model, then set "
            "ASR_DIARIZATION_TOKEN in .env."
        )
    try:
        pipeline = Pipeline.from_pretrained(model_name, use_auth_token=token)
    except Exception as exc:
        raise RuntimeError(
            f"说话人分离模型加载失败：{model_name}。请确认已安装 pyannote.audio、已接受模型授权，并配置 ASR_DIARIZATION_TOKEN 或 HF_TOKEN。"
        ) from exc

    if device and device != "cpu":
        try:
            import torch

            pipeline.to(torch.device(device))
        except Exception:
            pass

    speaker_count = int(os.getenv("ASR_SPEAKER_COUNT", "2"))
    kwargs: dict[str, Any] = {}
    if speaker_count > 0:
        kwargs["num_speakers"] = speaker_count
    result = pipeline(str(wav_path), **kwargs)

    turns: list[dict[str, Any]] = []
    for turn, _, speaker in result.itertracks(yield_label=True):
        turns.append(
            {
                "start": round(float(turn.start), 2),
                "end": round(float(turn.end), 2),
                "speaker": str(speaker),
            }
        )
    if not turns:
        raise RuntimeError("Pyannote speaker diarization finished but returned no speaker turns.")
    actual_speaker_count = len({turn["speaker"] for turn in turns if turn.get("speaker")})
    return {
        "engine": "pyannote.audio",
        "model": model_name,
        "requested_speaker_count": speaker_count,
        "speaker_count": actual_speaker_count,
        "turns": turns,
    }


def assign_speakers_to_segments(segments: list[dict[str, Any]], turns: list[dict[str, Any]]) -> None:
    speaker_map: dict[str, str] = {}
    next_index = 1
    last_label = "发言人1"
    for segment in segments:
        raw_speaker = best_speaker_for_segment(segment, turns)
        if raw_speaker:
            if raw_speaker not in speaker_map:
                speaker_map[raw_speaker] = f"发言人{next_index}"
                next_index += 1
            last_label = speaker_map[raw_speaker]
        segment["speaker"] = last_label


def assign_turn_speakers_to_segments(segments: list[dict[str, Any]]) -> None:
    labels = ["发言人1", "发言人2"]
    current = 0
    previous_end = None
    for index, segment in enumerate(segments):
        start = float(segment.get("start") or 0)
        end = float(segment.get("end") or start)
        text = str(segment.get("text") or "").strip()
        if index > 0:
            gap = start - float(previous_end or start)
            duration = end - start
            if gap >= 0.35 or duration >= 1.2 or len(text) >= 8:
                current = 1 - current
        segment["speaker"] = labels[current]
        previous_end = end


def best_speaker_for_segment(segment: dict[str, Any], turns: list[dict[str, Any]]) -> str:
    start = float(segment.get("start") or 0)
    end = float(segment.get("end") or start)
    scores: dict[str, float] = {}
    for turn in turns:
        speaker = str(turn.get("speaker") or "")
        overlap = min(end, float(turn.get("end") or 0)) - max(start, float(turn.get("start") or 0))
        if speaker and overlap > 0:
            scores[speaker] = scores.get(speaker, 0.0) + overlap
    if not scores:
        return ""
    return max(scores.items(), key=lambda item: item[1])[0]


def format_speaker_transcript(segments: list[dict[str, Any]]) -> str:
    lines: list[str] = []
    for segment in segments:
        text = str(segment.get("text") or "").strip()
        if not text:
            continue
        speaker = str(segment.get("speaker") or "发言人1")
        start = format_timestamp(float(segment.get("start") or 0))
        end = format_timestamp(float(segment.get("end") or 0))
        lines.append(f"[{start}-{end}] {speaker}：{text}")
    return "\n".join(lines)


def count_segment_speakers(segments: list[dict[str, Any]]) -> int:
    return len({str(segment.get("speaker") or "") for segment in segments if segment.get("speaker")})


def format_timestamp(seconds: float) -> str:
    seconds = max(0, int(round(seconds)))
    return f"{seconds // 60:02d}:{seconds % 60:02d}"


def extract_text(result: Any) -> str:
    if isinstance(result, str):
        return result
    if isinstance(result, dict):
        return str(result.get("text") or result.get("sentence") or "")
    if isinstance(result, list):
        parts: list[str] = []
        for item in result:
            if isinstance(item, dict):
                if item.get("text"):
                    parts.append(str(item["text"]))
                elif item.get("sentence"):
                    parts.append(str(item["sentence"]))
            elif isinstance(item, str):
                parts.append(item)
        return "\n".join(part for part in parts if part.strip())
    return str(result or "")


def normalize_transcript_text(text: str) -> str:
    lines = [line.strip() for line in str(text).replace("\r\n", "\n").split("\n")]
    text = "\n".join(line for line in lines if line)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return to_simplified_chinese(text)


def to_simplified_chinese(text: str) -> str:
    try:
        from opencc import OpenCC

        return OpenCC("t2s").convert(text)
    except Exception:
        return translate_common_traditional_chars(text)


def translate_common_traditional_chars(text: str) -> str:
    table = str.maketrans(
        {
            "這": "这",
            "個": "个",
            "話": "话",
            "麼": "么",
            "樣": "样",
            "嗎": "吗",
            "們": "们",
            "還": "还",
            "現": "现",
            "實": "实",
            "時": "时",
            "會": "会",
            "說": "说",
            "讓": "让",
            "問": "问",
            "對": "对",
            "過": "过",
            "後": "后",
            "裡": "里",
            "裏": "里",
            "來": "来",
            "聽": "听",
            "給": "给",
            "寫": "写",
            "錄": "录",
            "轉": "转",
            "態": "态",
            "號": "号",
            "點": "点",
            "開": "开",
            "關": "关",
            "將": "将",
            "業": "业",
            "務": "务",
            "產": "产",
            "單": "单",
            "買": "买",
            "賣": "卖",
            "價": "价",
            "錢": "钱",
            "發": "发",
            "運": "运",
            "應": "应",
            "爲": "为",
            "為": "为",
        }
    )
    return text.translate(table)


def safe_stem(value: str) -> str:
    cleaned = re.sub(r"[^\w\u4e00-\u9fff.-]+", "_", value, flags=re.UNICODE).strip("._")
    return cleaned[:60] or "audio"


if __name__ == "__main__":
    sys.exit(main())
