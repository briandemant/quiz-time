For Speedrun and Karaoke, run `bash download-quiz-songs.sh` from the project root.
The app reads those MP3s from `.data/quiz-downloads/`.
Run `bash prepare-speedrun-clips.sh` after downloading or trimming the Speedrun
tracks, or after editing `src/lib/speedrun-durations.json`. It creates the short
WAV clues from the MP3s. The app needs these WAVs for the timed buttons.

Kronologi and Transmogrif use text clues. Hits uses xylophone clues. None of
these rounds needs an MP3. Edit the Hits titles and bars in `src/lib/quiz-data.ts`.

The Sound screen plays a random cue when the host selects a question. The five
selection cues are from Mixkit ([Sound Effects Free License](https://mixkit.co/license/modal/sfxFree)):
Christmas Reveal Tones, Happy Bells Notification, Magic Festive Melody, Magic
Wand Sparkle, and Relaxing Bell Chime. The cues are trimmed and use a short fade.

For a protected Vercel preview, run `node stage-vercel-audio.mjs` before
deploying from the project directory with `vercel deploy --environment preview`.
The script copies the required tracks and clips into `public/audio/quiz/`.
These files are not tracked in Git, so deploy from the machine that has them.
The Preview environment needs `KV_REST_API_URL` and `KV_REST_API_TOKEN` from
the connected Redis store. Keep Vercel Authentication on: anyone with access
to the preview can view answers and control the shared game.
