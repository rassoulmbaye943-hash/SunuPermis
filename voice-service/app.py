import io
import os
import secrets
from functools import lru_cache

import librosa
import numpy as np
import soundfile as sf
import torch
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel
from transformers import WhisperForConditionalGeneration, WhisperProcessor
from parler_tts import ParlerTTSForConditionalGeneration
from transformers import AutoTokenizer

app = FastAPI(title="SunuPermis Open Voice", version="1.0.0")
TOKEN = os.getenv("VOICE_SERVICE_TOKEN", "").strip()
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
DTYPE = torch.float16 if DEVICE == "cuda" else torch.float32
ASR_WO_ID = os.getenv("ASR_WO_MODEL", "AIHubSN/M-Kiriku-ASR")
ASR_FR_ID = os.getenv("ASR_FR_MODEL", "openai/whisper-small")
TTS_ID = os.getenv("TTS_WO_MODEL", "CONCREE/Adia_TTS")


def authorize(value: str | None):
    if not TOKEN or not value or not secrets.compare_digest(value, "Bearer " + TOKEN):
        raise HTTPException(status_code=401, detail="Unauthorized")


@lru_cache(maxsize=1)
def load_wolof_asr():
    processor = WhisperProcessor.from_pretrained(ASR_WO_ID, token=os.getenv("HF_TOKEN"))
    model = WhisperForConditionalGeneration.from_pretrained(
        ASR_WO_ID, torch_dtype=DTYPE, token=os.getenv("HF_TOKEN")
    ).to(DEVICE)
    model.eval()
    return processor, model


@lru_cache(maxsize=1)
def load_french_asr():
    processor = WhisperProcessor.from_pretrained(ASR_FR_ID)
    model = WhisperForConditionalGeneration.from_pretrained(
        ASR_FR_ID, torch_dtype=DTYPE
    ).to(DEVICE)
    model.eval()
    return processor, model


@lru_cache(maxsize=1)
def load_wolof_tts():
    model = ParlerTTSForConditionalGeneration.from_pretrained(
        TTS_ID, torch_dtype=DTYPE
    ).to(DEVICE)
    tokenizer = AutoTokenizer.from_pretrained(TTS_ID)
    model.eval()
    return model, tokenizer


def audio_from_bytes(raw: bytes):
    try:
        audio, sample_rate = sf.read(io.BytesIO(raw), dtype="float32")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Invalid WAV audio") from exc
    if audio.ndim > 1:
        audio = np.mean(audio, axis=1)
    if sample_rate != 16000:
        audio = librosa.resample(audio, orig_sr=sample_rate, target_sr=16000)
    if len(audio) < 8000:
        raise HTTPException(status_code=422, detail="Audio too short")
    if len(audio) > 16000 * 120:
        raise HTTPException(status_code=413, detail="Audio exceeds 120 seconds")
    return audio


def transcribe(audio: np.ndarray, language: str):
    processor, model = load_wolof_asr() if language == "wo" else load_french_asr()
    tokenizer = processor.tokenizer
    if language == "wo":
        tokens = ["<|startoftranscript|>", "<|wo|>", "<|transcribe|>", "<|notimestamps|>"]
        ids = [tokenizer.convert_tokens_to_ids(token) for token in tokens]
        if any(token_id is None or token_id == tokenizer.unk_token_id for token_id in ids):
            raise HTTPException(status_code=500, detail="Wolof language tokens are missing in this model")
        decoder_ids = torch.tensor([ids], device=DEVICE)
    else:
        decoder_ids = None

    pieces = []
    chunk_size = 28 * 16000
    overlap = 2 * 16000
    step = chunk_size - overlap
    for start in range(0, len(audio), step):
        chunk = audio[start:start + chunk_size]
        if len(chunk) < 8000:
            continue
        features = processor.feature_extractor(
            chunk, sampling_rate=16000, return_tensors="pt"
        ).input_features.to(DEVICE, dtype=DTYPE)
        with torch.inference_mode():
            kwargs = {"input_features": features, "max_new_tokens": 440}
            if decoder_ids is not None:
                kwargs["decoder_input_ids"] = decoder_ids
            else:
                kwargs["language"] = "french"
                kwargs["task"] = "transcribe"
            generated = model.generate(**kwargs)
        piece = processor.batch_decode(generated, skip_special_tokens=True)[0].strip()
        if piece:
            pieces.append(piece)
        if start + chunk_size >= len(audio):
            break
    return " ".join(pieces).strip()


@app.get("/health")
def health():
    return {"status": "ok", "device": DEVICE, "models": "lazy-loaded"}


@app.post("/transcribe")
async def transcribe_audio(request: Request, authorization: str | None = Header(default=None)):
    authorize(authorization)
    language = request.query_params.get("language", "fr")
    if language not in ("fr", "wo"):
        raise HTTPException(status_code=400, detail="Language must be fr or wo")
    raw = await request.body()
    if len(raw) < 100:
        raise HTTPException(status_code=400, detail="Audio is empty")
    if len(raw) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio too large")
    audio = audio_from_bytes(raw)
    text = transcribe(audio, language)
    if not text:
        raise HTTPException(status_code=422, detail="No speech recognized")
    return {"texte": text, "langue": language}


class SpeakRequest(BaseModel):
    text: str


@app.post("/speak")
def speak(payload: SpeakRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is empty")
    if len(text) > 200:
        raise HTTPException(status_code=413, detail="Maximum 200 characters per request")
    model, tokenizer = load_wolof_tts()
    description = "A warm, natural Senegalese Wolof voice, clear and friendly, with a conversational flow, suitable for a driving lesson."
    inputs = tokenizer(description, return_tensors="pt").input_ids.to(DEVICE)
    prompt = tokenizer(text, return_tensors="pt").input_ids.to(DEVICE)
    with torch.inference_mode():
        audio = model.generate(input_ids=inputs, prompt_input_ids=prompt)
    samples = audio.detach().cpu().numpy().squeeze()
    output = io.BytesIO()
    sf.write(output, samples, 24000, format="WAV", subtype="PCM_16")
    return Response(content=output.getvalue(), media_type="audio/wav",
                    headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})
