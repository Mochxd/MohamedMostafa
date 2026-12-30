# Mohamed Mostafa

My portfolio, drawn mostly from small dots. The beetle on the first screen is a bug I fixed in Appium, Selenium or SHAFT. Touch it and the dots run away. Squash it and they come back as the next one.

It is plain HTML, CSS and JavaScript, with no build step and no outside requests. Open `index.html` to run it.

## Change it

- **Text, dates and contact details:** `index.html`
- **A fix:** edit its row in the `fixes` list in `index.html`. The first screen reads its text from there. Its beetle is the matching line of `BUGS` in `script.js`.
- **A story or a tip:** the `stories` section in `index.html`
- **Videos and LinkedIn posts:** `content.json`, then run `python3 tools/update.py render`. Don't edit between the `auto` comments in `index.html`, because the update rewrites those parts.
- **Newest fixes:** the list under the dots in `index.html`
- **Pull request counts:** the list under "one dot per merged pull request" in `script.js`, plus the total and date in `index.html`
- **CV:** replace `Mohamed CV.pdf`, keeping the name
- **Portrait:** `portrait.js` holds the dots, made from a photo with `tools/portrait.py photo.jpg`
- **After changing `style.css`, `script.js` or `portrait.js`:** raise the `?v=` number in `index.html`, so returning visitors don't keep the old file
- **Colours:** the variables at the top of `style.css`

The font is Urbanist. Its licence is in `fonts/`.

## Daily update

`.github/workflows/update.yml` checks my YouTube channel every evening. A new video becomes the main one on the page, and the one before it moves to a list below. Shorts are skipped. If nothing is new, nothing changes.

- **Add a LinkedIn post:** on GitHub, open Actions, "Update the portfolio", "Run workflow", and paste the post's link and a title. LinkedIn doesn't let ordinary apps read a member's posts, so this step is by hand.
- **Remove a video:** delete it from `videos` in `content.json`, put its id in `hidden_videos`, and run `python3 tools/update.py render`.
- **If it stops:** GitHub pauses scheduled jobs after 60 days without activity in the repository. Turn it on again from the same Actions page.
- **Test it:** `python3 -m unittest discover tests`
