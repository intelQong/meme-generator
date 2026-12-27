export const $ = (selector, root = document) => root.querySelector(selector);

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = value => String(value).replace(/[&<>"']/g, c => ESCAPES[c]);

export const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

let timer;

export function toast(message, action) {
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

/** Open the system picker. On a phone it offers the photo library, the camera and files. */
export function pickFile(accept, capture) {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    if (capture) {
      input.capture = capture;
    }
    input.hidden = true;
    // Safari drops the event if the input isn't in the page.
    document.body.append(input);
    input.onchange = () => {
      resolve(input.files[0] ?? null);
      input.remove();
    };
    input.oncancel = () => {
      resolve(null);
      input.remove();
    };
    input.click();
  });
}

export const imageFrom = data => [...(data?.files ?? [])].find(file => file.type.startsWith('image/')) ?? null;
