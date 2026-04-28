# Quiz Time Setup

## Routes

- `/audience` for the big-screen display.
- `/host` for host controls (question picking, audio reveal, scoring).

## Audio clips

- Put MP3 files in `public/audio/`.
- Default clip names follow this pattern: `cat-<category>-<points>.mp3`.
- Example: `cat-2-300.mp3`.

## Editing quiz content

- Category names and default clip metadata are in `src/lib/quiz-data.ts`.

## Sync behavior

- Host and audience views sync through `GET/POST /api/state`.
- State is kept in memory, perfect for a local team-day setup.
