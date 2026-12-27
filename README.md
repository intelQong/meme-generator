# Meme Generator

A free meme maker for iPhone, Android and computers. Every font, color and layout is unlocked, with no ads and no forced watermark.

**[Open the app](https://intelqong.github.io/meme-generator/)** · Free for noncommercial use ([license](#license))

![Four phone screens: the home screen, a prop and speech bubble, a captioned collage, and the deep fried filter](screenshots/phone.jpg)

## Features

**Start from anything**

- About 100 built-in templates that work offline, plus Imgflip's current most popular formats when online
- Search by name or by describing the picture ("man looking back at another woman")
- Your own photo, the camera, a link, a blank page, or a collage of up to 9 pictures in 23 arrangements

**Make it yours**

- Layouts: classic, caption bar, social post, poster, breaking news, quote and freestyle
- 37 fonts plus your own, 16 ready-made looks, gradients, outlines, shadows, glow, curved text and highlighted words
- Speech, thought and shout bubbles that grow with the text
- 18 props such as deal-with-it glasses and laser eyes, plus emoji and your own pictures as stickers
- Pen, marker, neon line, arrows and circles
- 14 filters including deep fried, and sliders for brightness, contrast, color, warmth, blur, pixelate, dark edges and grain
- Crop templates, your own photos and added pictures, freely or to a set shape, and change the crop later
- Hide a face or a name with a black bar, pixels or blur
- Drag, pinch and rotate everything, with snapping, layers, undo and redo

**Save and share**

- Full-resolution JPG or PNG through share, download or copy
- Square, portrait, story and wide sizes, and your own watermark if you want one
- Drafts saved automatically, reusable templates, favorites and recents

## Install it on your phone

**iPhone:** open [the app](https://intelqong.github.io/meme-generator/) in Safari, tap **Share**, then **Add to Home Screen**.

**Android:** open it in Chrome, open the menu, then tap **Add to Home screen**.

The first launch downloads about 10 MB so the app works offline. Imgflip templates work offline once you've used them.

## Privacy

There are no accounts and no tracking code. Your photos, drafts and fonts stay on your device. When you're online, the app loads its list of popular templates and their pictures from Imgflip.

## Development

HTML, CSS and strict TypeScript with no runtime dependencies, built with [Parcel](https://parceljs.org/). One [canvas](https://developer.mozilla.org/docs/Web/API/Canvas_API) renderer draws both the preview and the exported file, so they always match.

| Where | What |
| --- | --- |
| `src/js/index.ts` | Home screen: templates, search, drafts |
| `src/js/editor/editor.ts` | Editor screen and tools |
| `src/js/editor/gestures.ts` | Drag, pinch and rotate |
| `src/js/editor/render.ts` | Drawing the meme |
| `src/js/editor/collage.ts` | Collage arrangements |
| `src/js/editor/cropping.ts`, `cropper.ts` | Cropping, and its screen |
| `src/js/editor/drawing.ts`, `props.ts` | Freehand drawing and meme props |
| `src/js/editor/effects.ts` | Photo filters and deep fry |
| `src/js/editor/layouts.ts` | Classic, caption bar, poster and other layouts |
| `src/js/editor/looks.ts` | Ready-made text looks |
| `src/js/editor/templates-data.ts` | Built-in templates, search words and text positions |

### Prerequisites

- **[nvm](https://github.com/nvm-sh/nvm)** (Node Version Manager)

The required Node.js version is managed via **nvm** and defined in the `.nvmrc` file.  
Once the correct Node version is active, the bundled npm version will be used automatically.

### Installation

Clone the repository to your local machine:

```sh
git clone https://github.com/intelQong/meme-generator.git
```

Navigate to the project's directory and install the dependencies:

```sh
npm install
```

### Running the application

To run the application in development mode, run the following command:

```sh
npm start -- --open
```

This will start the development server and open the application in your default web browser.

### Adding a template

1. Put the picture in `src/assets/meme-templates`.
2. Add an entry to `LOCAL` in `src/js/editor/templates-data.ts` with a name and words that describe the picture.
3. Optionally add `boxes` to place the text, and `isNew` to show it under "New this month".

### Tests

```sh
npm run typecheck
npm run lint
npm test
```

### Building the application for production

To build the application for production, run the following command:

```sh
npm run build
```

This will create a `dist` directory containing the production build of the application.

### Deployment

To deploy the application, run the following command:

```sh
npm run deploy
```

This will build the application first and then deploy it to GitHub Pages in the `gh-pages` branch.

## Credits

Made by [intelQong](https://github.com/intelQong/meme-generator).

Built on [Meme Generator](https://github.com/georapbox/meme-generator) by George Raptis. Popular templates come from [Imgflip](https://imgflip.com/). Each font's license sits beside it in `src/assets/fonts`.

## License

**Free for personal and other noncommercial use.** You can use, change and share this app, but not for commercial purposes, under the [PolyForm Noncommercial License 1.0.0](./LICENSE). For commercial use, [contact intelQong](https://github.com/intelQong).

- Memes you make with the app are not covered by this license.
- Parts taken from the original Meme Generator by George Raptis stay under the [MIT License](./LICENSE-MIT).
- Many meme templates are film stills or photos that belong to their owners. No license here covers those pictures.
