# Mohamed Mostafa

My portfolio, drawn mostly from small dots. The beetle on the first screen is a bug I fixed in Appium, Selenium or SHAFT. Touch it and the dots run away. Squash it and they come back as the next one.

It is plain HTML, CSS and JavaScript, with no build step and no outside requests. Open `index.html` to run it.

## Change it

- **Text, dates and contact details:** `index.html`
- **A fix:** edit its row in the `fixes` list in `index.html`. The first screen reads its text from there. Its beetle is the matching line of `BUGS` in `script.js`.
- **A story, a tip or the video:** the `stories` section in `index.html`
- **Pull request counts:** the list under "one dot per merged pull request" in `script.js`, plus the total and date in `index.html`
- **CV:** replace `Mohamed CV.pdf`, keeping the name
- **Portrait:** `portrait.js` holds the dots, made from a photo with `tools/portrait.py photo.jpg`
- **After changing `style.css`, `script.js` or `portrait.js`:** raise the `?v=` number in `index.html`, so returning visitors don't keep the old file
- **Colours:** the variables at the top of `style.css`

The font is Urbanist. Its licence is in `fonts/`.
