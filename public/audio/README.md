For Speedrun and Karaoke, run `bash download-quiz-songs.sh` from the project root.
The app reads those MP3s from `.data/quiz-downloads/`.

Put any other quiz MP3s in `.data/audio/`. The default filename is
`cat-<category>-<points>.mp3`, for example `cat-4-100.mp3`.

The final category (Hits) uses xylophone clues and does not need MP3 files.
Edit its song titles and pipe-separated bars in `src/lib/quiz-data.ts`.
