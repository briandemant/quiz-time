For Speedrun and Karaoke, run `bash download-quiz-songs.sh` from the project root.
The app reads those MP3s from `.data/quiz-downloads/`.
Run `bash prepare-speedrun-clips.sh` after downloading or trimming the Speedrun
tracks, or after editing `src/lib/speedrun-durations.json`. It creates the short
WAV clues from the MP3s. The app needs these WAVs for the timed buttons.

Put any other quiz MP3s in `.data/audio/`. The default filename is
`cat-<category>-<points>.mp3`, for example `cat-4-100.mp3`.

The final category (Hits) uses xylophone clues and does not need MP3 files.
Edit its song titles and pipe-separated bars in `src/lib/quiz-data.ts`.
