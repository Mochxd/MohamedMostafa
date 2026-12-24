# Mohamed Mostafa's bug collection

My portfolio. Eight bugs crawl over the first screen, and each one is a bug I fixed in Appium, Selenium or SHAFT. Catch one to read what it did and open the pull request.

It is plain HTML, CSS and JavaScript, with no build step and no outside requests.

## Run it

```bash
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` directly works too.

## Change it

- **Text, dates and contact details:** `index.html`
- **A bug in the collection:** edit its `<article data-bug="…">` in `index.html`, and its look in `BUGS` at the top of `script.js`
- **Pull request counts:** `GROUPS` in `script.js`, plus the total and date in the "merged pull requests" section of `index.html`
- **CV:** replace `Mohamed CV.pdf`, keeping the name
- **Colours:** the variables at the top of `style.css`

Fonts are Dela Gothic One and Atkinson Hyperlegible. Their licences are in `fonts/`.
