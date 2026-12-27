// Every font is open licensed; each licence sits beside its file in assets/fonts.
export interface Font {
  family: string;
  label: string;
  url: string;
}

export const FONTS: Font[] = [
  {
    family: 'Pressuru',
    label: 'Impact style',
    url: new URL('../../assets/fonts/Pressuru/Pressuru.ttf', import.meta.url).href
  },
  { family: 'Anton', label: 'Anton', url: new URL('../../assets/fonts/anton/anton-400.woff2', import.meta.url).href },
  {
    family: 'Bebas Neue',
    label: 'Bebas Neue',
    url: new URL('../../assets/fonts/bebasneue/bebasneue-400.woff2', import.meta.url).href
  },
  {
    family: 'Oswald',
    label: 'Oswald',
    url: new URL('../../assets/fonts/Oswald/Oswald-Bold.ttf', import.meta.url).href
  },
  {
    family: 'Roboto Condensed',
    label: 'Roboto Condensed',
    url: new URL('../../assets/fonts/RobotoCondensed/RobotoCondensed-Bold.ttf', import.meta.url).href
  },
  {
    family: 'Archivo Black',
    label: 'Archivo Black',
    url: new URL('../../assets/fonts/archivoblack/archivoblack-400.woff2', import.meta.url).href
  },
  { family: 'Inter', label: 'Inter', url: new URL('../../assets/fonts/inter/inter-700.woff2', import.meta.url).href },
  {
    family: 'Montserrat',
    label: 'Montserrat',
    url: new URL('../../assets/fonts/montserrat/montserrat-800.woff2', import.meta.url).href
  },
  {
    family: 'Poppins',
    label: 'Poppins',
    url: new URL('../../assets/fonts/poppins/poppins-700.woff2', import.meta.url).href
  },
  {
    family: 'Roboto',
    label: 'Roboto',
    url: new URL('../../assets/fonts/Roboto/Roboto-Bold.ttf', import.meta.url).href
  },
  {
    family: 'Open Sans',
    label: 'Open Sans',
    url: new URL('../../assets/fonts/OpenSans/OpenSans-Bold.ttf', import.meta.url).href
  },
  {
    family: 'Fredoka',
    label: 'Fredoka',
    url: new URL('../../assets/fonts/fredoka/fredoka-700.woff2', import.meta.url).href
  },
  {
    family: 'Comic Neue',
    label: 'Comic Neue',
    url: new URL('../../assets/fonts/comicneue/comicneue-700.woff2', import.meta.url).href
  },
  {
    family: 'Bangers',
    label: 'Bangers',
    url: new URL('../../assets/fonts/bangers/bangers-400.woff2', import.meta.url).href
  },
  {
    family: 'Luckiest Guy',
    label: 'Luckiest Guy',
    url: new URL('../../assets/fonts/luckiestguy/luckiestguy-400.woff2', import.meta.url).href
  },
  {
    family: 'Titan One',
    label: 'Titan One',
    url: new URL('../../assets/fonts/titanone/titanone-400.woff2', import.meta.url).href
  },
  {
    family: 'Lilita One',
    label: 'Lilita One',
    url: new URL('../../assets/fonts/lilitaone/lilitaone-400.woff2', import.meta.url).href
  },
  {
    family: 'Bungee',
    label: 'Bungee',
    url: new URL('../../assets/fonts/bungee/bungee-400.woff2', import.meta.url).href
  },
  {
    family: 'Alfa Slab One',
    label: 'Alfa Slab',
    url: new URL('../../assets/fonts/alfaslabone/alfaslabone-400.woff2', import.meta.url).href
  },
  {
    family: 'Black Ops One',
    label: 'Black Ops',
    url: new URL('../../assets/fonts/blackopsone/blackopsone-400.woff2', import.meta.url).href
  },
  {
    family: 'Permanent Marker',
    label: 'Permanent Marker',
    url: new URL('../../assets/fonts/permanentmarker/permanentmarker-400.woff2', import.meta.url).href
  },
  {
    family: 'Rock Salt',
    label: 'Rock Salt',
    url: new URL('../../assets/fonts/rocksalt/rocksalt-400.woff2', import.meta.url).href
  },
  {
    family: 'Patrick Hand',
    label: 'Patrick Hand',
    url: new URL('../../assets/fonts/patrickhand/patrickhand-400.woff2', import.meta.url).href
  },
  {
    family: 'Caveat',
    label: 'Caveat',
    url: new URL('../../assets/fonts/caveat/caveat-700.woff2', import.meta.url).href
  },
  {
    family: 'Pacifico',
    label: 'Pacifico',
    url: new URL('../../assets/fonts/pacifico/pacifico-400.woff2', import.meta.url).href
  },
  {
    family: 'Lobster',
    label: 'Lobster',
    url: new URL('../../assets/fonts/lobster/lobster-400.woff2', import.meta.url).href
  },
  {
    family: 'Playfair Display',
    label: 'Playfair',
    url: new URL('../../assets/fonts/playfairdisplay/playfairdisplay-800.woff2', import.meta.url).href
  },
  {
    family: 'Libre Baskerville',
    label: 'Baskerville',
    url: new URL('../../assets/fonts/librebaskerville/librebaskerville-700.woff2', import.meta.url).href
  },
  {
    family: 'Cinzel',
    label: 'Cinzel',
    url: new URL('../../assets/fonts/cinzel/cinzel-700.woff2', import.meta.url).href
  },
  {
    family: 'UnifrakturCook',
    label: 'Gothic',
    url: new URL('../../assets/fonts/unifrakturcook/unifrakturcook-700.woff2', import.meta.url).href
  },
  {
    family: 'Courier Prime',
    label: 'Courier Prime',
    url: new URL('../../assets/fonts/CourierPrime/CourierPrime-Bold.ttf', import.meta.url).href
  },
  {
    family: 'Special Elite',
    label: 'Typewriter',
    url: new URL('../../assets/fonts/specialelite/specialelite-400.woff2', import.meta.url).href
  },
  {
    family: 'VT323',
    label: 'Terminal',
    url: new URL('../../assets/fonts/vt323/vt323-400.woff2', import.meta.url).href
  },
  {
    family: 'Press Start 2P',
    label: 'Pixel',
    url: new URL('../../assets/fonts/pressstart2p/pressstart2p-400.woff2', import.meta.url).href
  },
  {
    family: 'Monoton',
    label: 'Monoton',
    url: new URL('../../assets/fonts/monoton/monoton-400.woff2', import.meta.url).href
  },
  {
    family: 'Creepster',
    label: 'Creepster',
    url: new URL('../../assets/fonts/creepster/creepster-400.woff2', import.meta.url).href
  },
  {
    family: 'Nosifer',
    label: 'Nosifer',
    url: new URL('../../assets/fonts/nosifer/nosifer-400.woff2', import.meta.url).href
  }
];

const loading = new Map<string, Promise<unknown>>();

export function addFont(family: string, source: string | ArrayBuffer): Promise<unknown> {
  // Quoted family names: some contain digits. Registered as normal weight so canvas never fakes bold.
  const face = new FontFace(family, source);
  const promise = face.load().then(() => document.fonts.add(face));
  loading.set(family, promise);
  return promise;
}

export function loadFont(family: string): Promise<unknown> {
  if (!loading.has(family)) {
    const font = FONTS.find(f => f.family === family);
    if (!font) {
      return Promise.resolve();
    }
    addFont(family, `url(${font.url})`).catch(err => {
      loading.delete(family);
      console.error(`Could not load font ${family}`, err);
    });
  }
  return loading.get(family)?.catch(() => {}) ?? Promise.resolve();
}
