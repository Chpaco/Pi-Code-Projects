### Execution Sequence:

 1. Activate: source tts_generator/venv/bin/activate
 2. (Wait for prompt change)
 3. Run Program: streamlit run tts_generator/app.py

 ### Performance Notes

 - The first generation request loads the Qwen3-TTS model, so this initial call may take longer.
 - Later requests should be faster because the model remains loaded in memory.
 - For faster GPU inference, install `flash-attn` in the same environment if your GPU and PyTorch support it.
 - If you need lower latency over maximum quality, consider using a smaller TTS model or disabling sampling via `do_sample=False` in the generation call.
