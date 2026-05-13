import importlib.util
import torch
from qwen_tts import Qwen3TTSModel

class TTSEngine:
    """
    A lightweight wrapper for the Qwen3-TTS model that loads lazily and uses GPU-friendly settings.
    """

    def __init__(self):
        self._model = None
        self._model_loaded = False
        self._torch_dtype = torch.float32
        self._device = "cpu"

    def _flash_attn_available(self) -> bool:
        return importlib.util.find_spec("flash_attn") is not None

    def _select_dtype(self) -> torch.dtype:
        if torch.cuda.is_available():
            return torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
        return torch.float32

    def _load_model(self):
        if self._model is not None:
            return

        print("--- Initializing Qwen3-TTS Model (first generation only) ---")
        MODEL_ID = "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"

        use_cuda = torch.cuda.is_available()
        self._torch_dtype = self._select_dtype()
        self._device = "cuda" if use_cuda else "cpu"
        attn_impl = "flash_attention_2" if use_cuda and self._flash_attn_available() else None
        device_map = "auto" if use_cuda else "cpu"

        try:
            self._model = Qwen3TTSModel.from_pretrained(
                MODEL_ID,
                device_map=device_map,
                torch_dtype=self._torch_dtype,
                attn_implementation=attn_impl,
            )
            self._model_loaded = True
            print(f"--- Qwen3-TTS Model loaded on {self._device} with dtype={self._torch_dtype} ---")
            if use_cuda and attn_impl is None:
                print("--- Optional: install flash-attn for faster attention kernels on CUDA. ---")
        except Exception as e:
            print("FATAL ERROR loading TTS Model. Ensure CUDA drivers and PyTorch are correctly configured in the container.")
            print(f"Error details: {e}")
            self._model = None
            self._model_loaded = False

    @property
    def model(self):
        if self._model is None:
            self._load_model()
        return self._model

    def generate_speech(self, text: str, language: str = "English", instruct: str = "", sr: int = 12):
        """
        Generates audio using the Voice Design model based on text and instructions.
        Returns raw WAV data (numpy array) and sample rate.
        """
        if self.model is None:
            raise ConnectionError("TTS Model failed to initialize. Check container setup logs.")

        print(f"Generating speech for '{text[:50]}...' with instruction: '{instruct}'")

        try:
            with torch.no_grad():
                if torch.cuda.is_available():
                    with torch.autocast(device_type="cuda", dtype=self._torch_dtype):
                        wavs, generated_sr = self.model.generate_voice_design(
                            text=text,
                            language=language,
                            instruct=instruct,
                        )
                else:
                    wavs, generated_sr = self.model.generate_voice_design(
                        text=text,
                        language=language,
                        instruct=instruct,
                    )

            return wavs[0], generated_sr
        except Exception as e:
            print(f"Error during TTS generation: {e}")
            raise

# Create a global wrapper that loads only when first needed.
tts_engine = TTSEngine()
