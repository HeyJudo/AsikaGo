# Transcription fixtures

These are synthetic silence, generated with FFmpeg on December 6, 2026.
They contain no speech or personal information. Human recordings are never
committed. Tests send these files only to the fake OpenAI HTTP handler.

```sh
ffmpeg -f lavfi -i anullsrc=r=48000:cl=mono -t 1 -c:a libopus transcribe.webm
ffmpeg -f lavfi -i anullsrc=r=48000:cl=mono -t 60 -c:a libopus transcribe-minute.webm
ffmpeg -f lavfi -i anullsrc=r=48000:cl=mono -t 61 -c:a libopus transcribe-long.webm
ffmpeg -f lavfi -i anullsrc=r=48000:cl=mono -t 1 -c:a aac -movflags frag_keyframe+empty_moov transcribe.mp4
```
