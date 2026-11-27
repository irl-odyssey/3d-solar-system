import { planets, sun } from './data.js';
import './style.css';

const $ = (id) => document.getElementById(id);
const pad = (value) => String(value).padStart(2, '0');
const events = new AbortController();
const { signal } = events;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let active = null;
let selected = null;
let panelOpen = false;
let motion = !reducedMotion.matches;
let scene;

for (const planet of planets) $('destination').append(new Option(planet.name, planet.id));

function readUrl() {
  const params = new URLSearchParams(location.search);
  const planet = planets.find(({ id }) => id === params.get('planet'));
  active = planet?.id ?? null;
  selected = planet?.missions.some(({ slug }) => slug === params.get('mission')) ? params.get('mission') : null;
}

function writeUrl() {
  const params = new URLSearchParams(location.search);
  params.delete('planet');
  params.delete('mission');
  if (active) params.set('planet', active);
  if (selected) params.set('mission', selected);
  const query = params.toString();
  history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
}

function entryButton(index, label, count, accent, onClick, pressed) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.style.setProperty('--accent', accent);
  button.setAttribute('aria-pressed', String(pressed));
  const number = document.createElement('span');
  number.className = 'entry-index';
  number.textContent = pad(index);
  const name = document.createElement('span');
  name.textContent = label;
  button.append(number, name);
  if (count !== undefined) {
    const total = document.createElement('span');
    total.className = 'entry-count';
    total.textContent = pad(count);
    button.append(total);
  }
  button.addEventListener('click', onClick);
  item.append(button);
  return item;
}

function render() {
  const planet = planets.find(({ id }) => id === active);
  const mission = planet?.missions.find(({ slug }) => slug === selected);
  $('destination').value = active ?? '';
  $('overview').hidden = !active;
  $('map-title').textContent = (mission?.name ?? planet?.name ?? 'All worlds').toUpperCase();
  $('mission-panel').hidden = !panelOpen;
  $('panel-toggle').setAttribute('aria-expanded', String(panelOpen));
  $('mission-panel').style.setProperty('--accent', planet?.accent ?? '#5eead4');

  $('panel-kind').textContent = planet ? `${planet.kind} / ${pad(planets.indexOf(planet) + 1)}` : 'SECTOR / SOLAR SYSTEM';
  $('panel-title').textContent = planet?.name ?? 'All worlds';
  $('panel-description').textContent = planet?.description ?? sun.description;
  $('panel-description').hidden = Boolean(mission);
  $('panel-facts').hidden = !planet || Boolean(mission);
  if (planet) {
    $('fact-distance').textContent = planet.distance;
    $('fact-year').textContent = planet.year;
    $('fact-day').textContent = planet.day;
  }
  $('mission-detail').hidden = !mission;
  if (mission) {
    $('mission-name').textContent = mission.name;
    $('mission-meta').textContent = `${mission.agency} / ${mission.when}`;
    $('mission-summary').textContent = mission.summary;
    $('mission-link').href = mission.href;
  }

  $('list-title').textContent = planet ? 'MISSIONS IN ORBIT' : 'DESTINATIONS';
  $('entries').replaceChildren(...(planet
    ? planet.missions.map((item, index) => entryButton(index + 1, item.name, undefined, planet.accent, () => selectMission(planet.id, item.slug), item.slug === selected))
    : planets.map((item, index) => entryButton(index + 1, item.name, item.missions.length, item.accent, () => focusPlanet(item.id), false))));
}

function announce(text) {
  $('selection-status').textContent = text;
}

function focusPlanet(id) {
  active = id;
  selected = null;
  panelOpen = panelOpen || Boolean(id);
  scene?.focus(id);
  render();
  writeUrl();
  const planet = planets.find((item) => item.id === id);
  announce(planet ? `${planet.name}. ${planet.missions.length} missions in orbit.` : 'All worlds.');
}

function selectMission(planetId, slug) {
  if (active !== planetId) {
    active = planetId;
    scene?.focus(planetId);
  }
  selected = slug;
  panelOpen = true;
  scene?.select(slug);
  render();
  writeUrl();
  const mission = planets.find(({ id }) => id === planetId).missions.find((item) => item.slug === slug);
  announce(`${mission.name}. ${mission.summary}`);
}

function backToPlanet() {
  selected = null;
  scene?.select(null);
  render();
  writeUrl();
}

function setMotion(enabled) {
  motion = enabled;
  $('motion-toggle').setAttribute('aria-pressed', String(motion));
  scene?.motion(motion);
}

function showFallback(error) {
  console.error('The 3D solar system is unavailable:', error);
  scene?.dispose();
  scene = undefined;
  $('stage').setAttribute('aria-busy', 'false');
  $('loading').textContent = '3D rendering is unavailable in this browser. Use the destination list to explore every world and mission.';
  $('loading').hidden = false;
  document.querySelectorAll('[data-camera], #motion-toggle').forEach((button) => { button.disabled = true; });
  panelOpen = true;
  render();
}

$('destination').addEventListener('change', (event) => focusPlanet(event.target.value || null), { signal });
$('overview').addEventListener('click', () => focusPlanet(null), { signal });
$('back-to-planet').addEventListener('click', backToPlanet, { signal });
$('panel-toggle').addEventListener('click', () => { panelOpen = !panelOpen; render(); }, { signal });
$('motion-toggle').addEventListener('click', () => setMotion(!motion), { signal });
document.querySelectorAll('[data-camera]').forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.dataset.camera;
    if (action === 'recenter') scene?.recenter();
    else scene?.[action](Number(button.dataset.direction));
  }, { signal });
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || event.target instanceof HTMLSelectElement) return;
  if (selected) backToPlanet();
  else if (active) focusPlanet(null);
}, { signal });
reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) setMotion(false); }, { signal });

readUrl();
panelOpen = Boolean(active);
render();
setMotion(motion);

try {
  const { createSolarSystem } = await import('./scene.js');
  scene = createSolarSystem({
    host: $('stage'),
    sun,
    planets,
    onPlanet: focusPlanet,
    onMission: selectMission,
    onOverview: () => focusPlanet(null),
    onError: showFallback,
  });
  scene.motion(motion);
  if (active) scene.focus(active);
  if (selected) scene.select(selected);
  $('loading').hidden = true;
  $('stage').setAttribute('aria-busy', 'false');
} catch (error) {
  showFallback(error);
}

export function dispose() {
  events.abort();
  scene?.dispose();
  scene = undefined;
}

// Keep back/forward-cache restores usable; a normal page exit releases GPU resources.
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) dispose();
}, { signal });
if (import.meta.hot) import.meta.hot.dispose(dispose);
