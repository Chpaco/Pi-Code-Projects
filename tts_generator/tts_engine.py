import torch
import soundfile as sf
from qwen_tts import Qwen3TTSModel
import os

class TTSEngine:
    """
    A singleton class to manage and access the Qwen3-TTS model instance efficiently.
    """
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(TTSEngine, cls).__new__(cls)
            # Initialize model only if it hasn't been done already
            cls._instance._model = None
            cls._instance._model_loaded = False # Track loading state

            try:
                print("--- Initializing Qwen3-TTS Model (This may take a moment on the first run)... ---")
                MODEL_ID = "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign" 
                
                # Check for CUDA availability to set up device correctly
                use_cuda = torch.cuda.is_available()

                cls._instance._model = Qwen3TTSModel.from_pretrained(
                    MODEL_ID,
                    device_map="cuda:0" if use_cuda else "cpu", # Use CUDA only if available
                    dtype=torch.bfloat16,
                    # Only try to use flash attention if we know CUDA is present AND the package might be installed
                    attn_implementation="flash_attention_2" if use_cuda and 'flash_attn' in os.environ else None 
                )
                print("--- Qwen3-TTS Model successfully loaded. ---")
                cls._instance._model_loaded = True

            except Exception as e:
                print(f"FATAL ERROR loading TTS Model. Ensure CUDA drivers and PyTorch are correctly configured in the container.")
                print(f"Error details: {e}")
                # Set the internal attribute directly to None instead of trying to write to the property
                cls._instance._model = None 
                cls._instance._model_loaded = False
        return cls._instance

    @property
    def model(self):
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
            # Use generate_voice_design as it handles the 'instruct' parameter 
            wavs, generated_sr = self.model.generate_voice_design(
                text=text,
                language=language,
                instruct=instruct,
            )
            return wavs[0], generated_sr # Return first (and only) result
        except Exception as e:
            print(f"Error during TTS generation: {e}")
            raise

# Initialize the engine globally to ensure loading happens immediately/on first call.
tts_engine = TTSEngine()