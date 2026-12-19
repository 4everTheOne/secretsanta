# Secret Santa

<img align="right" height="160" src="https://user-images.githubusercontent.com/1037931/87014534-92e21280-c1cc-11ea-9675-5f2c0f3c287f.png"/>

**Plan the whole gift exchange from one page.** Add your group, set a couple of rules
("nobody draws their partner", "the cousins don't get each other"), and Secret Santa
does the rest: it pairs everyone up and hands you a personal assignment link for each
person to share however you like. No accounts, no emails, no backend.

<p align="center">
  <img src="docs/demo.gif" alt="Demo of the Secret Santa planner" width="800"/>
</p>

Check it live at [https://4evertheone.github.io/secretsanta](https://4evertheone.github.io/secretsanta) 🎄

## Features

- 🎁 **The whole exchange in one page** – add participants, set rules, generate pairings and share the results. No signup, no install.
- 👥 **Participants with gift hints** – `Alex (loves coffee)` keeps a hint attached to each person, and it shows up on their assignment page.
- 🔗 **Rules that match real life** – `=Sam` forces a pair, `!Alex` forbids one. Great for couples, families, or the friend who always draws the same person.
- 👪 **Groups** – sort people into families or teams and choose which groups are allowed to exchange gifts with each other.
- 🔒 **Private, encrypted assignment links** – everyone gets a personal link that only reveals their own recipient. Share it by email, chat, or carrier pigeon.
- 💬 **Custom share messages** – write your own template with `{{participant}}`, `{{recipient}}` and `{{link}}`.
- 📝 **Assignment instructions** – add a note with budget, exchange date or `{{giftHint}}` to every pairing page.
- 📤 **CSV / TSV export** – download the full draw if you want to keep a record.
- 🎨 **Event themes** – go classic with Secret Santa, or use the year-round Secret Gift look.
- 🌍 **Multilingual** – English, Spanish, French and Portuguese.
- 🖥️ **Private by design** – everything runs in your browser. Your list and the draw never touch a server.

## How it works

1. **Add your participants** – type them in or paste one per line.
2. **Set the rules** – must-give/must-not-give pairs and group restrictions.
3. **Generate and share** – get a personal link per person, copy the messages, and you're done.

## Run locally

Requires Node.js and Yarn 4 (pinned in `package.json`).

```bash
yarn install
yarn vite        # start the dev server
yarn vite build  # production build into dist/
```

The app is served under `/secretsanta/` during development (see `vite.config.mts`).

## Event themes

Themes are registered in `src/themes/index.ts`. Each theme provides a translation namespace, page styling, and a card-decoration component. Add its localized copy under `themes.<translationKey>` in each `src/i18n` resource, and keep the shared participant and pairing flow in the common UI. Theme-specific React components and styles belong in `src/themes`.

## Contributing

Contributions are welcome!

- **Bugs & ideas:** open an issue describing what you expected and what happened.
- **Code:** fork the repo, create a branch, and open a pull request.
- **Before pushing:** run `yarn vitest run` and `yarn vite build`.

## Credits

Forked from [arcanis/secretsanta](https://github.com/arcanis/secretsanta). The original project was created by Maël Nison.

## Support

If this tool saved your gift exchange, you can drop a friendly note in the issues or support [4everTheOne on GitHub Sponsors](https://github.com/sponsors/4everTheOne).

## License (MIT)

> **Copyright © 2026 4everTheOne**
> **Copyright © 2015 Maël Nison**
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
