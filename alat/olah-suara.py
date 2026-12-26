"""Ekstrak, isolasi spektral (STFT Wiener), dan master 12 aset audio jernih & aman di telinga ke simulator/aset/suara/.

Sumber rekaman pemilik (tidak masuk git):
- GS019857.mp4 (GoPro Max, tikungan + klakson dekat + decit flens)
- GS019858.mp4 (GoPro Max, lokomotif CC206 + tikungan + klakson sedang/jauh + angin/sawah/burung)
- GX015808_kompres.mp4 (GoPro 7, gerbong kereta di jalur lurus)
- GX015804_kompres.mp4 (GoPro 7, ambience pinggir jalan/tol Indonesia)
"""

from __future__ import annotations

import json
import math
import os
import struct
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import uniform_filter
from scipy.signal import istft, stft

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "simulator" / "aset" / "suara"
SR = 44100
BITRATE = "128k"
LIM = "alimiter=limit=0.78:attack=5:release=60:level=disabled"

V57 = r"I:\Punyaku\01_FOOTAGE\2026-11-25_Rabu_Hunting-Wisuda-FIF-22\GoPro Max\GS019857.mp4"
V58 = r"I:\Punyaku\01_FOOTAGE\2026-11-25_Rabu_Hunting-Wisuda-FIF-22\GoPro Max\GS019858.mp4"
V08 = r"I:\Punyaku\01_FOOTAGE\2026-08-17_Senin_Hunting-Kereta-AlJabbar\GoPro 7\GX015808_kompres.mp4"
V04 = r"I:\Punyaku\01_FOOTAGE\2026-08-17_Senin_Hunting-Kereta-AlJabbar\GoPro 7\GX015804_kompres.mp4"

# Hapus berkas lama yang tidak dipakai / ditolak hasil ear-audit
STALE_FILES = ["klakson-keras.mp3", "alam-serangga.mp3", "burung-2.mp3", "burung-3.mp3"]

# 5 one-shot terisolasi (STFT Wiener + band rolloff + energy gate), 128k mono:
# (nama, sumber, ss, dur, noise_ss, noise_dur, alpha, floor, (f_lo, f_hi), af)
ISOLATED_CLIPS = [
    (
        "klakson-dekat.mp3",
        V57,
        18.05,
        2.65,
        16.3,
        1.5,
        3.6,
        0.004,
        (240.0, 4200.0),
        f"loudnorm=I=-15:TP=-2.5:LRA=7,{LIM}",
    ),
    (
        "klakson-sedang.mp3",
        V58,
        153.45,
        2.65,
        151.3,
        1.5,
        1.8,
        0.015,
        (230.0, 4000.0),
        f"loudnorm=I=-16:TP=-2.5:LRA=7,{LIM}",
    ),
    (
        "klakson-jauh1.mp3",
        V58,
        38.1,
        3.5,
        36.3,
        1.5,
        2.6,
        0.006,
        (220.0, 3800.0),
        f"loudnorm=I=-16:TP=-2.5:LRA=7,{LIM}",
    ),
    (
        "klakson-jauh2.mp3",
        V58,
        99.2,
        3.3,
        97.4,
        1.5,
        2.6,
        0.006,
        (220.0, 3800.0),
        f"loudnorm=I=-16:TP=-2.5:LRA=7,{LIM}",
    ),
    (
        "burung-1.mp3",
        V58,
        69.0,
        1.25,
        66.8,
        1.4,
        2.4,
        0.008,
        (1700.0, 9500.0),
        f"loudnorm=I=-20:TP=-2.5:LRA=7,{LIM}",
    ),
]

# 7 loop kontinu berkantong frekuensi bersih & nyaman di telinga, 128k:
# (nama, sumber, ss, dur, channels, af)
LOOP_CLIPS = [
    (
        "kereta-loko.mp3",
        V58,
        194.6,
        5.2,
        1,
        f"highpass=f=32,lowpass=f=3800,equalizer=f=85:t=q:w=1.0:g=3.0,equalizer=f=220:t=q:w=1.2:g=1.5,loudnorm=I=-17:TP=-2.5:LRA=7,{LIM}",
    ),
    (
        "kereta-lurus.mp3",
        V08,
        208.9,
        7.7,
        1,
        f"highpass=f=75,lowpass=f=11000,loudnorm=I=-17:TP=-2.5:LRA=7,{LIM}",
    ),
    (
        "kereta-tikungan.mp3",
        V58,
        202.0,
        15.5,
        1,
        f"highpass=f=75,lowpass=f=11000,equalizer=f=3200:t=q:w=1.2:g=-1.5,loudnorm=I=-17:TP=-2.5:LRA=7,{LIM}",
    ),
    (
        "kereta-decit.mp3",
        V57,
        39.6,
        10.4,
        1,
        f"highpass=f=1050,lowpass=f=6500,equalizer=f=3200:t=q:w=1.2:g=-2.0,loudnorm=I=-20:TP=-2.5:LRA=7,{LIM}",
    ),
    (
        "alam-angin.mp3",
        V58,
        47.5,
        14.5,
        2,
        f"highpass=f=45,lowpass=f=1800,loudnorm=I=-23:TP=-2.5:LRA=8,{LIM}",
    ),
    (
        "alam-sawah.mp3",
        V58,
        134.0,
        10.5,
        2,
        f"highpass=f=180,lowpass=f=7500,loudnorm=I=-23:TP=-2.5:LRA=8,{LIM}",
    ),
    (
        "alam-jalan.mp3",
        V04,
        45.6,
        10.4,
        1,
        f"highpass=f=65,lowpass=f=3800,loudnorm=I=-22:TP=-2.5:LRA=8,{LIM}",
    ),
]


def extract_pcm_f32(src: str, ss: float, dur: float) -> np.ndarray:
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-ss",
            f"{ss:.3f}",
            "-t",
            f"{dur:.3f}",
            "-i",
            src,
            "-vn",
            "-ac",
            "1",
            "-ar",
            str(SR),
            "-f",
            "f32le",
            "-",
        ]
    )
    return np.frombuffer(raw, dtype=np.float32).copy()


def soft_band_mask(freqs: np.ndarray, f_lo: float, f_hi: float) -> np.ndarray:
    """Raised-cosine soft bandpass envelope in frequency domain."""
    lo_edge = max(40.0, f_lo * 0.72)
    hi_edge = min(SR * 0.49, f_hi * 1.22)
    m = np.ones_like(freqs, dtype=np.float64)

    lo_zone = (freqs >= lo_edge) & (freqs < f_lo)
    m[freqs < lo_edge] = 0.0
    if np.any(lo_zone):
        u = (freqs[lo_zone] - lo_edge) / max(f_lo - lo_edge, 1.0)
        m[lo_zone] = 0.5 - 0.5 * np.cos(np.pi * u)

    hi_zone = (freqs > f_hi) & (freqs <= hi_edge)
    m[freqs > hi_edge] = 0.0
    if np.any(hi_zone):
        u = (freqs[hi_zone] - f_hi) / max(hi_edge - f_hi, 1.0)
        m[hi_zone] = 0.5 + 0.5 * np.cos(np.pi * u)

    return m[:, None]


def apply_energy_gate(y: np.ndarray, fade_in_s: float = 0.06, fade_out_s: float = 0.16) -> np.ndarray:
    """Apply smooth start/end envelope gate based on active signal energy."""
    n = len(y)
    if n < 256:
        return y
    win = int(0.025 * SR)
    kernel = np.ones(win, dtype=np.float64) / win
    env = np.sqrt(np.convolve(y.astype(np.float64) ** 2, kernel, mode="same") + 1e-12)
    peak_env = float(np.max(env))
    if peak_env < 1e-6:
        return y

    thr = max(peak_env * 0.09, 1e-4)
    active = np.where(env >= thr)[0]
    if active.size == 0:
        return y

    pad_pre = int(0.05 * SR)
    pad_post = int(0.14 * SR)
    i0 = max(0, int(active[0]) - pad_pre)
    i1 = min(n, int(active[-1]) + pad_post)

    out = y.copy()
    fi = min(int(fade_in_s * SR), max(1, (i1 - i0) // 4))
    fo = min(int(fade_out_s * SR), max(1, (i1 - i0) // 3))

    out[:i0] = 0.0
    out[i1:] = 0.0
    if fi > 1:
        t = np.linspace(0.0, 1.0, fi)
        out[i0 : i0 + fi] *= 0.5 - 0.5 * np.cos(np.pi * t)
    if fo > 1:
        t = np.linspace(0.0, 1.0, fo)
        out[i1 - fo : i1] *= 0.5 + 0.5 * np.cos(np.pi * t)

    edge = min(int(0.015 * SR), n // 8)
    if edge > 1:
        out[:edge] *= np.linspace(0.0, 1.0, edge)
        out[-edge:] *= np.linspace(1.0, 0.0, edge)
    return out


def isolate_spectral(
    sig: np.ndarray,
    noise: np.ndarray,
    alpha: float,
    floor: float,
    band: tuple[float, float],
) -> np.ndarray:
    nperseg = 2048
    noverlap = 1536
    freqs, _, z_sig = stft(sig, fs=SR, window="hann", nperseg=nperseg, noverlap=noverlap)
    _, _, z_noise = stft(noise, fs=SR, window="hann", nperseg=nperseg, noverlap=noverlap)

    n_psd = np.percentile(np.abs(z_noise) ** 2, 85, axis=1, keepdims=True)
    p_sig = np.abs(z_sig) ** 2
    mask = np.clip(1.0 - alpha * n_psd / (p_sig + 1e-12), floor, 1.0)
    mask = uniform_filter(mask, size=(3, 3))
    mask *= soft_band_mask(freqs, band[0], band[1])

    _, y = istft(z_sig * mask, fs=SR, window="hann", nperseg=nperseg, noverlap=noverlap)
    y = y[: len(sig)]
    if len(y) < len(sig):
        y = np.pad(y, (0, len(sig) - len(y)))
    y = apply_energy_gate(y.astype(np.float32))
    return y.astype(np.float32)


def encode_pcm_to_mp3(pcm: np.ndarray, out_path: Path, af: str) -> None:
    cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-f",
        "f32le",
        "-ar",
        str(SR),
        "-ac",
        "1",
        "-i",
        "-",
        "-af",
        af,
        "-ar",
        str(SR),
        "-ac",
        "1",
        "-b:a",
        BITRATE,
        str(out_path),
    ]
    subprocess.run(cmd, input=pcm.tobytes(), check=True)


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "json",
            str(path),
        ],
        text=True,
    )
    return float(json.loads(out)["format"]["duration"])


def measure_peak_rms(path: Path) -> tuple[float, float]:
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-ac",
            "1",
            "-ar",
            "22050",
            "-f",
            "s16le",
            "-",
        ]
    )
    n = len(raw) // 2
    if n == 0:
        return 0.0, -99.0
    samples = struct.unpack(f"<{n}h", raw)
    peak = max(abs(s) for s in samples) / 32768.0
    rms = math.sqrt(sum(s * s for s in samples) / n) / 32768.0
    rms_db = 20.0 * math.log10(max(rms, 1e-6))
    return peak, rms_db


def main() -> int:
    for src in (V57, V58, V08, V04):
        if not os.path.exists(src):
            print(f"ERROR: sumber tidak ditemukan: {src}", file=sys.stderr)
            return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for stale in STALE_FILES:
        p = OUT_DIR / stale
        if p.exists():
            p.unlink()
            print(f"[DEL]  {stale}")

    total_bytes = 0
    ok = True

    print("=== Isolated One-Shots (STFT Wiener, 128k) ===")
    for name, src, ss, dur, noise_ss, noise_dur, alpha, floor, band, af in ISOLATED_CLIPS:
        out_path = OUT_DIR / name
        sig = extract_pcm_f32(src, ss, dur)
        noise = extract_pcm_f32(src, noise_ss, noise_dur)
        clean = isolate_spectral(sig, noise, alpha=alpha, floor=floor, band=band)
        encode_pcm_to_mp3(clean, out_path, af=af)

        size = out_path.stat().st_size
        total_bytes += size
        got_dur = probe_duration(out_path)
        peak, rms_db = measure_peak_rms(out_path)
        status = "OK"
        if size < 1024 or peak > 0.85 or rms_db < -45.0 or abs(got_dur - dur) > 0.35:
            status = "WARN"
            ok = False
        print(
            f"[{status}] {name:20s} {size/1024:6.1f} KB  ch=1  dur={got_dur:5.2f}s (target {dur:5.2f}s)  peak={peak:.3f}  rms={rms_db:5.1f} dB"
        )

    print("\n=== Clean Frequency-Pocket Loops (128k) ===")
    for name, src, ss, dur, ch, af in LOOP_CLIPS:
        out_path = OUT_DIR / name
        cmd = [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-ss",
            f"{ss:.3f}",
            "-t",
            f"{dur:.3f}",
            "-i",
            src,
            "-vn",
            "-af",
            af,
            "-ac",
            str(ch),
            "-ar",
            str(SR),
            "-b:a",
            BITRATE,
            str(out_path),
        ]
        subprocess.run(cmd, check=True)
        size = out_path.stat().st_size
        total_bytes += size
        got_dur = probe_duration(out_path)
        peak, rms_db = measure_peak_rms(out_path)
        status = "OK"
        if size < 1024 or peak > 0.85 or rms_db < -45.0 or abs(got_dur - dur) > 0.35:
            status = "WARN"
            ok = False
        print(
            f"[{status}] {name:20s} {size/1024:6.1f} KB  ch={ch}  dur={got_dur:5.2f}s (target {dur:5.2f}s)  peak={peak:.3f}  rms={rms_db:5.1f} dB"
        )

    total_files = len(ISOLATED_CLIPS) + len(LOOP_CLIPS)
    print(f"\nTotal: {total_files} berkas, {total_bytes/1024/1024:.2f} MB -> {OUT_DIR}")
    return 0 if ok else 2


if __name__ == "__main__":
    raise SystemExit(main())
