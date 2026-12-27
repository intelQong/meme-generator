import type { Template } from './templates-data.ts';
import type { TextArea } from './model.ts';
import { LOCAL, ONLINE_HINTS, ONLINE_SKIP } from './templates-data.ts';

const ONLINE_LIST = 'https://api.imgflip.com/get_memes';
const FILLER = new Set(['a', 'an', 'the', 'at', 'of', 'in', 'on', 'to', 'and', 'with', 'is', 'his', 'her', 'meme']);

export interface OnlineMeme {
  id: string;
  name: string;
  url: string;
  box_count: number;
}

/** Built-in templates in popularity order, mixed with the formats people are captioning right now. */
export function merge(online: OnlineMeme[]): Template[] {
  const byOnlineName = new Map(LOCAL.map(t => [t.online, t]));
  const popular: Template[] = [];

  for (const meme of online) {
    if (ONLINE_SKIP.includes(meme.name)) {
      continue;
    }
    const local = byOnlineName.get(meme.name);
    popular.push(
      local ?? {
        id: `online-${meme.id}`,
        name: meme.name,

        boxes: evenBoxes(meme.box_count),
        url: meme.url,
        ...(ONLINE_HINTS[meme.name] ?? { words: '' })
      }
    );
  }
  return [...popular, ...LOCAL.filter(t => !popular.includes(t))];
}

/** Without known positions, stack three or more captions down the picture; two or fewer use top and bottom. */
function evenBoxes(count: number): TextArea[] | undefined {
  return count > 2 && count < 8
    ? Array.from({ length: count }, (_, i): TextArea => [0.04, (i + 0.1) / count, 0.92, 0.8 / count])
    : undefined;
}

export async function fetchOnline(): Promise<OnlineMeme[]> {
  const res = await fetch(ONLINE_LIST, { signal: AbortSignal.timeout?.(10000) });
  const body = (await res.json()) as { data: { memes: OnlineMeme[] } };
  return body.data.memes.filter(m => /^https:\/\/i\.imgflip\.com\//.test(m.url));
}

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);

/** Find templates by name or by describing the picture: "man looking back at another woman". */
export function search(templates: Template[], query: string): Template[] {
  const all = wordsOf(query);
  const terms = all.filter(w => !FILLER.has(w));
  if (!terms.length) {
    return all.length ? [] : templates;
  }
  return templates
    .map((template, order) => {
      const name = wordsOf(template.name);
      const words = wordsOf(template.words);
      let hits = 0;
      let score = 0;
      for (const term of terms) {
        const inName = name.some(w => w.startsWith(term));
        const inWords = words.some(w => w.startsWith(term) || (w.length > 3 && term.startsWith(w)));
        hits += inName || inWords ? 1 : 0;
        score += inName ? 1.5 : inWords ? 1 : 0;
      }
      return { template, order, hits, score };
    })
    .filter(r => r.hits >= Math.max(1, Math.ceil(terms.length * 0.6)))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(r => r.template);
}
