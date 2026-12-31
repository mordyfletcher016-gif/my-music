# My music player

Plays your own audio files in the browser, installs to a phone's home screen and works offline.

Host it with GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.
Songs are stored on the phone and never uploaded. After changing any file, change `VERSION` in `sw.js`.

Worldwide search uses the public Audius API and the Internet Archive.

The tracks in `pacer/` are original. Their number is the steps per minute.

The lock screen pictures in `art/` are drawn by `tools/make_scenes.js`.

Pacer music is made by `tools/make_pacers.py` (original mix) and `tools/make_world.py` (styles).

Fonts: Dela Gothic One and Figtree, SIL Open Font License.
