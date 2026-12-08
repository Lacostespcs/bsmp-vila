const dialog = document.querySelector('#connect');
const tablist = dialog.querySelector('[role="tablist"]');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];
const notice = document.querySelector('#notice');

function selectEdition(edition) {
  notice.textContent = '';
  for (const tab of tabs) {
    const panelID = tab.getAttribute('aria-controls');
    const selected = panelID === edition;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(panelID).hidden = !selected;
  }
}

for (const button of document.querySelectorAll('[data-play]')) {
  button.addEventListener('click', () => {
    selectEdition(button.dataset.play || 'java');
    dialog.showModal();
  });
}
dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());

for (const tab of tabs) {
  tab.addEventListener('click', () => selectEdition(tab.getAttribute('aria-controls')));
}
tablist.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  let index = tabs.indexOf(document.activeElement);
  if (event.key === 'Home') index = 0;
  else if (event.key === 'End') index = tabs.length - 1;
  else index = (index + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
  tabs[index].click();
  tabs[index].focus();
});

for (const button of dialog.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const field = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(field.textContent);
      notice.textContent = field.id === 'bedrock-port' ? 'Porta copiada!' : 'Endereço copiado!';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(field);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      notice.textContent = 'Texto selecionado. Use a opção de copiar do seu navegador.';
    }
  });
}

const particles = document.querySelector('.particles');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (let index = 0; index < 30; index++) {
    const particle = document.createElement('i');
    particle.style.setProperty('--x', `${(index * 37) % 100}%`);
    particle.style.setProperty('--size', `${2 + index % 4}px`);
    particle.style.setProperty('--delay', `${-(index * 1.31)}s`);
    particle.style.setProperty('--time', `${9 + index % 8}s`);
    particles.append(particle);
  }
}

const navLinks = document.querySelectorAll('.nav nav a');
function updateNavigation() {
  const target = location.hash || '#inicio';
  for (const link of navLinks) {
    const current = link.hash === target;
    link.classList.toggle('current', current);
    if (current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', updateNavigation);
updateNavigation();

const address = document.querySelector('#java-host').textContent.trim();
const bedrockAddress = document.querySelector('#bedrock-host').textContent.trim();
const bedrockPort = document.querySelector('#bedrock-port').textContent.trim();
const statusURL = 'https://api.mcstatus.io/v2/status';

const editionStatus = {
  java: `${statusURL}/java/${address}?query=false`,
  bedrock: `${statusURL}/bedrock/${bedrockAddress}:${bedrockPort}`,
};

const statusLabels = {
  online: 'Online',
  offline: 'Offline',
  sleeping: 'Em repouso',
  unavailable: 'Indisponível',
};

async function updateServerStatus(edition, url) {
  const element = document.querySelector(`[data-server-status="${edition}"]`);
  let state = 'unavailable';

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (response.ok) {
      const { online, motd } = await response.json();
      const description = typeof motd?.clean === 'string' ? motd.clean : '';
      const sleeping = /\b(?:in deep sleep|asleep)\b[\s\S]*?\bjoin to wake\b/i.test(description);

      if (online === false) state = 'offline';
      if (online === true) state = sleeping ? 'sleeping' : 'online';
    }
  } catch {
    // A falha da consulta não indica que o servidor está offline.
  }

  if (element.dataset.state !== state) {
    element.dataset.state = state;
    element.querySelector('[data-status-label]').textContent = statusLabels[state];
  }
}

function refreshServerStatus() {
  for (const [edition, url] of Object.entries(editionStatus)) {
    void updateServerStatus(edition, url);
  }
}

refreshServerStatus();
window.setInterval(refreshServerStatus, 60000);
