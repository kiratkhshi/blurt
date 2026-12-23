# blurt

Paste your notes, hide them, type back what you remember. Then see what you missed.

![blurt](screenshot.jpg)

## How it works

- Paste notes, pick 1, 3, 5 or 10 minutes and start
- Type everything you remember
- Green words matched, red words were missing
- Retry only the missed facts, and see old scores in the history
- It matches key words and numbers, so it does not understand synonyms
- `?demo=1` plays by itself

## Run it

No install and no build step. Serve the folder with any static server:

```sh
python -m http.server 8000
```

Then open http://localhost:8000

Everything stays in your browser. The page makes no requests to other sites.

## How it was made

One prompt to Astra 6.3, 13 minutes, code not edited after. Clip: https://x.com/kiratkhshi/status/2133607269539758227

MIT license
