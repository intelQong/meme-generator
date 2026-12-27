# Meme Generator

A Progressive Web App (PWA) for creating memes.

## About

A free meme maker for phones and computers, with nothing locked: no paywall, no ads, no forced watermark.
It is plain HTML, CSS and JavaScript with no runtime dependencies. Memes are drawn with the [Canvas API](https://developer.mozilla.org/docs/Web/API/Canvas_API) and never leave your device.

## Live demo

👉 [Meme Generator](https://georapbox.github.io/meme-generator/)

## Features

- About 100 built-in templates that work offline, plus Imgflip's current most popular formats when online
- Search by name or by describing the picture ("man looking back at another woman")
- Layouts: classic, caption bar, social post, poster, breaking news, quote and freestyle
- Drag, pinch and rotate text, stickers and your own pictures; snapping, layers, undo and redo
- 37 fonts plus your own, 16 ready-made looks, gradients, outlines, shadows, glow, curved text, highlighted words
- Square, portrait, story and wide sizes
- Drafts saved automatically, reusable templates, favorites and recents
- Full-resolution JPG or PNG through share, download or copy

## Install on an iPhone

Open the site in Safari, tap Share, then **Add to Home Screen**.

## Where templates live

`src/js/editor/templates-data.js` lists every built-in template with its search words and text positions.
To refresh the "New this month" row, add the picture to `src/assets/meme-templates` and an entry with `isNew` there.

## Screenshots

The following screenshots show the application in action:

![meme](screenshots/screenshot.png)

## Development

Below are the instructions for setting up the development environment.

### Prerequisites

- **[nvm](https://github.com/nvm-sh/nvm)** (Node Version Manager)

The required Node.js version is managed via **nvm** and defined in the `.nvmrc` file.  
Once the correct Node version is active, the bundled npm version will be used automatically.

### Installation

Clone the repository to your local machine:

```sh
git clone git@github.com:georapbox/meme-generator.git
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

### Tests

```sh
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

## License

[The MIT License (MIT)](./LICENSE)
