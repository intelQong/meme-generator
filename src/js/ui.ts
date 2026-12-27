/** Find an element that must exist; a typo in a selector fails loudly instead of returning null. */
export function $<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(selector);
  if (!el) {
    throw new Error(`No element matches ${selector}`);
  }
  return el;
}

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas is not available');
  }
  return ctx;
}

export const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> =>
  new Promise(resolve => canvas.toBlob(resolve, type, quality));

/** The nearest matching ancestor of whatever an event hit. */
export const closest = <T extends HTMLElement = HTMLElement>(evt: Event, selector: string): T | null =>
  evt.target instanceof Element ? evt.target.closest<T>(selector) : null;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value: unknown) => String(value).replace(/[&<>"']/g, c => ESCAPES[c] ?? c);

export const icon = (name: string) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

let timer: ReturnType<typeof setTimeout> | undefined;

export function toast(message: string, action?: { label: string; run: () => void }) {
  const el = $('#toast');
  el.replaceChildren(message);
  if (action) {
    const button = document.createElement('button');
    button.textContent = action.label;
    button.onclick = () => {
      el.hidden = true;
      action.run();
    };
    el.append(button);
  }
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), action ? 6000 : 3500);
}

export const pickFile = async (accept: string, capture?: string): Promise<File | null> =>
  (await pickFiles(accept, { capture }))[0] ?? null;

/** Open the system picker. On a phone it offers the photo library, the camera and files. */
export function pickFiles(
  accept: string,
  { capture, multiple = false }: { capture?: string; multiple?: boolean } = {}
): Promise<File[]> {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    if (capture) {
      input.capture = capture;
    }
    input.hidden = true;
    // Safari drops the event if the input isn't in the page.
    document.body.append(input);
    input.onchange = () => {
      resolve([...(input.files ?? [])]);
      input.remove();
    };
    input.oncancel = () => {
      resolve([]);
      input.remove();
    };
    input.click();
  });
}

export const imageFrom = (data: DataTransfer | null) =>
  [...(data?.files ?? [])].find(file => file.type.startsWith('image/')) ?? null;
