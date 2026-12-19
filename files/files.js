const status = document.querySelector('#status');
const content = document.querySelector('#content');
const validKey = value => /^[A-Za-z0-9_-]{43}$/.test(value);

// The link's fragment stays in the browser. Only encrypted data is fetched.
async function importKey(secret) {
  const raw = atob(secret.replace(/-/g, '+').replace(/_/g, '/') + '=');
  return crypto.subtle.importKey('raw', Uint8Array.from(raw, c => c.charCodeAt(0)),
                                 'AES-GCM', false, ['decrypt']);
}

async function unlock(path, key, context) {
  const response = await fetch(path, { credentials: 'omit', cache: 'no-store' });
  if (!response.ok) throw new Error('File unavailable');
  const bytes = new Uint8Array(await response.arrayBuffer());
  return crypto.subtle.decrypt({
    name: 'AES-GCM',
    iv: bytes.subarray(0, 12),
    additionalData: new TextEncoder().encode(context)
  }, key, bytes.subarray(12));
}

function reveal(title) {
  document.title = title;
  status.hidden = true;
  content.hidden = false;
}

async function showFiles(key) {
  const data = await unlock('directory.bin', key, 'directory');
  const entries = JSON.parse(new TextDecoder().decode(data));
  for (const entry of entries) {
    if (!validKey(entry.key)) throw new Error('Invalid link');
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = entry.label + ' (PDF)';
    link.href = 'resume/#' + entry.key;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const copy = document.createElement('button');
    copy.textContent = 'Copy link';
    copy.setAttribute('aria-live', 'polite');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(link.href);
        copy.textContent = 'Copied';
        setTimeout(() => { copy.textContent = 'Copy link'; }, 2000);
      } catch {
        window.prompt('Copy the PDF link', link.href);
      }
    };
    item.append(link, copy);
    document.querySelector('#listing').append(item);
  }
  reveal('Files · Matthew E. Wang');
}

async function showDocument(key) {
  const pdf = await unlock('document.bin', key, 'pdf');
  const url = URL.createObjectURL(new Blob([pdf], {type: 'application/pdf'}));
  document.querySelector('#open').href = url;
  document.querySelector('#download').href = url;
  document.body.classList.add('viewer');
  reveal('Matthew E. Wang · Résumé');
  const preview = document.querySelector('#preview');
  if (navigator.pdfViewerEnabled && matchMedia('(min-width: 48rem) and (pointer: fine)').matches) {
    const frame = document.createElement('iframe');
    frame.title = 'Matthew E. Wang’s résumé';
    frame.src = url + '#view=FitH';
    preview.append(frame);
  } else {
    // Mobile browsers may download an embedded PDF instead of displaying it.
    try {
      const data = await unlock('preview.bin', key, 'preview');
      const image = new Image(1836, 2376);
      image.alt = 'Matthew E. Wang’s one-page résumé. Use Open PDF for selectable text.';
      image.src = URL.createObjectURL(new Blob([data], {type: 'image/webp'}));
      await image.decode();
      preview.append(image);
    } catch {
      const note = document.createElement('p');
      note.textContent = 'Select Open PDF above to view the résumé.';
      preview.append(note);
    }
  }
}

async function start() {
  const secret = location.hash.slice(1);
  if (!validKey(secret)) return;
  status.textContent = 'Opening…';
  try {
    const key = await importKey(secret);
    if (document.body.dataset.view === 'directory') await showFiles(key);
    else await showDocument(key);
  } catch {
    status.textContent = 'This link could not be opened. Check the full link and try again.';
  }
}

window.addEventListener('hashchange', () => location.reload());
start();
