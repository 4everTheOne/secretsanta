# Secret Santa

<img align="right" height="160" src="https://user-images.githubusercontent.com/1037931/87014534-92e21280-c1cc-11ea-9675-5f2c0f3c287f.png"/>

Check it live at [https://4evertheone.github.io/secretsanta](https://4evertheone.github.io/secretsanta) 🎄

Should you appreciate this tool, you can drop a friendly note in this repository's issues or support [4everTheOne on GitHub Sponsors](https://github.com/sponsors/4everTheOne).

## Event themes

Themes are registered in `src/themes/index.ts`. Each theme provides a translation namespace, page styling, and a card-decoration component. Add its localized copy under `themes.<translationKey>` in each `src/i18n` resource, and keep the shared participant and pairing flow in the common UI. Theme-specific React components and styles belong in `src/themes`.

## Credits

Forked from [arcanis/secretsanta](https://github.com/arcanis/secretsanta). The original project was created by Maël Nison.

<br/>

## License (MIT)

> **Copyright © 2026 4everTheOne**
> **Copyright © 2015 Maël Nison**
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
