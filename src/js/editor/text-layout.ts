import type { TextLayer } from './model.ts';

export interface Run {
  text: string;
  hot: boolean;
  width: number;
}

export interface Line {
  runs: Run[];
  width: number;
}

/** The parts of a canvas needed to measure text, so tests can stand in for it. */
export type Measurer = Pick<CanvasRenderingContext2D, 'font'> & { measureText(text: string): { width: number } };

const MIN_SIZE = 14;
const FALLBACK = '"Helvetica Neue", Arial, "Apple Color Emoji", "Noto Color Emoji", sans-serif';

export const fontString = (layer: Pick<TextLayer, 'font'>, size: number) => `${size}px "${layer.font}", ${FALLBACK}`;

const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;

/** Split into what a reader sees as single characters, so emoji and accents never break apart. */
export const characters = (text: string): string[] =>
  segmenter ? Array.from(segmenter.segment(text), s => s.segment) : Array.from(text);

/** "a *b c* d" → [{text:'a ',hot:false},{text:'b c',hot:true},{text:' d',hot:false}]. A lone star stays a star. */
export function parseHighlights(line: string): Omit<Run, 'width'>[] {
  return line
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map(part => (/^\*[^*]+\*$/.test(part) ? { text: part.slice(1, -1), hot: true } : { text: part, hot: false }));
}

function wrap(measure: (text: string) => number, text: string, maxWidth: number) {
  const lines: Line[] = [];
  let broke = false;

  for (const paragraph of text.split('\n')) {
    let runs: Omit<Run, 'width'>[] = [];
    let width = 0;

    const push = (chunk: string, hot: boolean) => {
      const w = measure(chunk);
      const last = runs.at(-1);
      if (last && last.hot === hot) {
        last.text += chunk;
      } else {
        runs.push({ text: chunk, hot });
      }
      width += w;
    };
    const flush = () => {
      const last = runs.at(-1);
      if (last) {
        last.text = last.text.trimEnd();
      }
      const kept = runs.map(run => ({ ...run, width: measure(run.text) }));
      lines.push({ runs: kept, width: kept.reduce((sum, run) => sum + run.width, 0) });
      runs = [];
      width = 0;
    };

    for (const { text: part, hot } of parseHighlights(paragraph)) {
      for (const word of part.split(/(\s+)/).filter(Boolean)) {
        const w = measure(word);
        if (/^\s+$/.test(word)) {
          if (width > 0) {
            push(word, hot);
          }
        } else if (width + w <= maxWidth) {
          push(word, hot);
        } else if (w <= maxWidth) {
          flush();
          push(word, hot);
        } else {
          broke = true;
          for (const char of characters(word)) {
            if (width > 0 && width + measure(char) > maxWidth) {
              flush();
            }
            push(char, hot);
          }
        }
      }
    }
    flush();
  }

  return { lines, broke };
}

/** Wrap a text layer to its width and, when it has a height limit, shrink it until it fits. */
export function layoutText(ctx: Measurer, layer: TextLayer) {
  const text = layer.caps ? layer.text.toUpperCase() : layer.text;
  let size = layer.size;

  for (;;) {
    ctx.font = fontString(layer, size);
    const { lines, broke } = wrap(s => ctx.measureText(s).width, text, layer.w);
    const lineHeight = size * layer.lineHeight;
    const height = lines.length * lineHeight;

    if (!layer.maxH || size <= MIN_SIZE || (height <= layer.maxH && !broke)) {
      return { size, lines, lineHeight, height, width: Math.max(...lines.map(l => l.width)) };
    }
    size = Math.max(MIN_SIZE, size * 0.94);
  }
}
