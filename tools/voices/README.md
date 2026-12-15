# How the spoken calls were made

The Mandarin calls in `audio/calls` are performed by an AI voice model, not recorded from people:
[Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) (Apache 2.0), run on a Mac with
`mlx-audio`. The game doesn't need any of this; it only plays the finished files.

In an empty folder with Python 3.12 (the model is a 4.5 GB download):

1. `pip install "mlx-audio[tts]==0.6.12" soundfile`, then `python <repo>/tools/voices/make.py 8`
2. `swiftc -parse-as-library <repo>/tools/voices/transcribe.swift -o asr && ./asr raw/*.wav > asr.txt`
   (macOS downloads its Mandarin speech files the first time)
3. `python <repo>/tools/voices/pick.py 8`

The 再来一轮 line came later. It copies each opponent's voice from their finished calls with the
[Base model](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) (another 4.5 GB), in the same folder:

4. `python <repo>/tools/voices/again.py 14`
5. `./asr again/*.wav > again.txt`
6. `python <repo>/tools/voices/again_pick.py` (running `pick.py` again removes this line, so redo step 6 after it)

Lessons: one take per person keeps the voice the same across calls. Exclamation marks together with strong emotion
words make the model scream at about 400 Hz, whoever is speaking, so each take uses one or the other.
