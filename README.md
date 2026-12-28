# C4: Cousin Comic Club Corporation

A directory of every game the club has made: https://henryonpoint.github.io/c4/

Plain HTML, CSS and JavaScript. No build step and no server.

- `games.json` is the list of games, `covers/` holds their pictures.
- Members sign in on the site with a nickname and the shared club password, then add, edit, tag, reorder or remove games. Each change is a commit here with their nickname on it, so anything can be undone.

## Turn it on (GitHub owner, once)

1. Repository **Settings > Pages**: deploy from the `main` branch, `/ (root)`.
2. Open https://henryonpoint.github.io/c4/#setup and follow the three steps.

## How sign in works

Setup encrypts a GitHub key with the club password (PBKDF2 and AES-GCM) and saves it as `club.json`. The right password unlocks the key in the member's browser. The key must be a fine-grained one limited to this repository, with Contents set to read and write.

- The locked key is public, so the password must be long. Setup suggests five random words.
- To change the password or remove someone: delete the old key on GitHub, then run setup again.
- The key lasts up to a year. When it runs out, run setup again.
