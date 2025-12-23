# ASCII Shader

A tiny demo that renders a shader-like ASCII art effect in the browser.

## Preview
![Preview](preview.gif)

## How to run
Opening `index.html` directly from the filesystem may prevent the JavaScript from loading in some browsers (due to file:// restrictions). Recommended: serve the folder with a local HTTP server and open the page over http://.

Recommended (Python):

```bash
python -m http.server 8000
# then open http://localhost:8000 in your browser
```

Alternative (Node):

```bash
npx http-server -p 8000
```

Or use the VS Code Live Server extension and open the served page.
