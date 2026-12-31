# On Beat

Plays your own audio files in the browser, installs to a phone's home screen and works offline.

Host it with GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.
Songs are stored on the phone and never uploaded. After changing any file, change `VERSION` in `sw.js`.

Three tabs: Run (pacer and live run), Music, My runs. Runs can be backed up to a file and restored from it.

The tracks in `pacer/` are original. Their number is the steps per minute.

`scene.js` draws the pixel runner. `tools/make_scenes.js` uses it to make the lock screen pictures in `art/` and the icons.

Pacer music is made by `tools/make_pacers.py` (original mix) and `tools/make_world.py` (styles).

Fonts: Press Start 2P and VT323, SIL Open Font License.
