import streamlit as st
from tts_engine import tts_engine
import soundfile as sf
import numpy as np
import io
import base64

st.set_page_config(page_title="Qwen3 TTS Generator", layout="wide")

def generate_and_stream_audio(text: str, instruction: str, language: str):
    """Calls the TTS engine and returns audio data bytes."""
    try:
        # Call the core generation function from tts_engine.py
        wavs, sr = tts_engine.generate_speech(
            text=text, 
            language=language, 
            instruct=instruction
        )

        # Convert numpy array (wavs) to in-memory WAV file buffer
        buffer = io.BytesIO()
        sf.write(buffer, wavs, sr, format='WAV')
        buffer.seek(0)
        return buffer, sr
    except ConnectionError as e:
        st.error(f"🔴 Model Error: {e}")
        return None, None
    except Exception as e:
        st.error(f"❌ An unexpected error occurred during generation: {e}")
        return None, None

def display_audio(buffer):
    """Displays the audio buffer in a Streamlit Audio player."""
    if buffer is not None:
        # Streamlit's audio component handles the file object directly
        st.audio(buffer, format="audio/wav")


def main():
    st.title("🎤 Qwen3 TTS Voice Designer")
    st.markdown("---")
    st.caption("Use this tool to synthesize speech with custom voice instructions leveraging the Qwen3-TTS Voice Design model.")

    # --- Sidebar for Configuration (UX) ---
    with st.sidebar:
        st.header("⚙️ Generation Settings")
        selected_language = st.selectbox(
            "Select Language", 
            options=["English", "Chinese"], # Limited options based on documentation provided
            index=0,
            help="Set the language for the audio generation."
        )

    # --- Main Input Area (UX) ---
    st.header("💬 Text and Voice Description")
    
    user_text = st.text_area(
        "📝 Text to Speak", 
        height=150, 
        placeholder="Enter the text you want the model to say here...",
        key="text_input"
    )

    user_instruction = st.text_area(
        "🔊 Voice Description / Instruction (e.g., tone, emotion, persona)",
        height=100, 
        placeholder="E.g.: 'Use a playful Japanese female voice with a light, nimble timbre.'",
        key="instruct_input"
    )

    st.markdown("---")

    # --- Generation Logic ---
    if st.button("✨ Generate Audio", type="primary"):
        if not user_text:
            st.warning("Please enter some text to speak!")
            return
        
        # Show loading state for better UX (Task 4.1)
        with st.spinner("🎧 Generating audio... This may take a moment as the model processes your request."):
            audio_buffer, sample_rate = generate_and_stream_audio(
                text=user_text,
                instruction=user_instruction,
                language=selected_language
            )

        if audio_buffer is not None:
            st.success("✅ Audio generated successfully!")
            
            # Display the result (Task 3.3 & 3.4)
            st.subheader("🎶 Generated Output")
            display_audio(audio_buffer)

        else:
             # Error messages are handled within generate_and_stream_audio, but we ensure the UI is clean.
            st.error("Generation failed. Please check the logs above.")


if __name__ == "__main__":
    main()