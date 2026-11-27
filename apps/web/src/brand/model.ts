import data from './characters.json' with { type: 'json' };
import partMotion from './part-motion.generated.json' with { type: 'json' };

export type Character = keyof typeof data.characters;
export type Emotion = keyof typeof data.faces;
export type CharacterVariant = 'outline' | 'filled';
export const characters = data.characters;
export const emotions = data.emotions as Array<{key: Emotion; name: string; use: string}>;
export const characterNames = Object.keys(characters) as Character[];
export const brandPages = [
  {path: '/brand/overview', label: 'Brand guidelines', description: 'A quiet kind of presence. The Ghost UI identity, voice, and visual language.'},
  {path: '/brand/characters', label: 'Gosh and friends', description: 'Meet the five Ghost UI Spirits: Gosh, Lumi, Ember, Jack, and Hex.'},
  {path: '/brand/assets', label: 'Brand assets', description: 'Download Ghost UI logos, icons, static and animated Spirits, and social artwork.'},
] as const;

export function escapeXml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

export function strokeFor(size: number) {
  if (!Number.isFinite(size) || size < 12 || size > 2048) throw new RangeError('Character size must be between 12 and 2048px.');
  // Optical icon master; illustration widths are equal in physical pixels, not scaled with the canvas.
  return {body: (size < 48 ? 1.5 : 3.5) * 120 / size, eye: (size < 48 ? 2.4 : 6) * 120 / size, mouth: (size < 48 ? 1.5 : 3.5) * 120 / size};
}

function mixHex(hex: string, target: string, amount: number) {
  const channel = (value: string, index: number) => parseInt(value.slice(index, index + 2), 16);
  const mixed = [1, 3, 5].map(index => Math.round(channel(hex, index) * (1 - amount) + channel(target, index) * amount));
  return `#${mixed.map(value => value.toString(16).padStart(2, '0')).join('')}`;
}

interface FacePart {tag: string; role: string; d?: string; transform?: string; cx?: string; cy?: string; rx?: string; ry?: string; filled?: boolean}
export interface MascotOptions {
  size?: number;
  emotion?: Emotion;
  variant?: CharacterVariant;
  theme?: 'light' | 'dark' | 'auto';
  night?: boolean | 'portrait';
  animated?: boolean;
  label?: string;
  id?: string;
}

export function mascotSvg(character: Character = 'gosh', options: MascotOptions = {}) {
  const {size = 160, variant = 'outline', theme = 'auto', label, animated = false} = options;
  const characterId: Character = Object.hasOwn(characters, character) ? character : 'gosh';
  const person = characters[characterId];
  const requestedEmotion = Object.hasOwn(data.faces, options.emotion ?? 'rest') ? options.emotion ?? 'rest' : 'rest';
  const night = Boolean(options.night);
  const portrait = options.night === 'portrait';
  const emotion = requestedEmotion;
  const id = (options.id ?? `brand-${characterId}`).replace(/[^a-zA-Z0-9_-]/g, '') || 'brand-character';
  const stroke = strokeFor(size);
  const paint = variant === 'filled' ? `url(#${id}-${night ? 'under' : 'body'})` : 'none';
  const color = variant === 'outline' ? (theme === 'dark' ? '#F4F4F5' : theme === 'auto' ? 'var(--foreground, #18181B)' : '#18181B') : '#18181B';
  const face: FacePart[] = data.faces[emotion] as FacePart[];
  const eyeCenters = person.eyes.map(d => {
    const match = /^M([\d.]+)\s+([\d.]+)v([\d.]+)$/.exec(d);
    if (!match) throw new Error(`Unsupported canonical eye path: ${d}`);
    return [+match[1], +match[2], +match[3]] as const;
  });
  const sx = (eyeCenters[1][0] - eyeCenters[0][0]) / 30;
  const sy = eyeCenters[0][2] / 10;
  const eyeMap = characterId === 'gosh' ? '' : `matrix(${sx} 0 0 ${sy} ${eyeCenters[0][0] - 45 * sx} ${eyeCenters[0][1] - 50 * sy})`;
  const faceTransform = emotion === 'rest' ? '' : eyeMap;
  const faceMarkup = face.map((part, index) => {
    const path = emotion === 'rest' && part.role.endsWith('eye') ? person.eyes[index] : part.d;
    const geometry = ['d','transform','cx','cy','rx','ry'].flatMap(key => {
      const value = key === 'd' ? path : part[key as keyof FacePart];
      return typeof value === 'string' ? [`${key}="${escapeXml(value)}"`] : [];
    }).join(' ');
    return `<g data-feature-motion="${part.role}"><${part.tag} data-brand-part="${part.role}" ${geometry} fill="${part.filled ? 'currentColor' : 'none'}" stroke="${part.filled ? 'none' : 'currentColor'}" stroke-width="${(part.role === 'mouth' ? stroke.mouth : stroke.eye) * size / 120}" vector-effect="non-scaling-stroke"/></g>`;
  }).join('');
  const lightId = `${id}-light`;
  const bodyId = `${id}-body`;
  const underId = `${id}-under`;
  const spillBlurId = `${id}-spill-blur`;
  const lightColor = person.pastel;
  const highlight = mixHex(lightColor, '#FFFFFF', .22);
  const depth = mixHex(lightColor, '#18181B', .09);
  const bodyStops = theme === 'auto'
    ? `<stop offset="0" stop-color="var(--brand-character-highlight, ${highlight})"/><stop offset=".56" stop-color="var(--brand-character-paint, ${lightColor})"/><stop offset="1" stop-color="var(--brand-character-depth, ${depth})"/>`
    : `<stop offset="0" stop-color="${highlight}"/><stop offset=".56" stop-color="${lightColor}"/><stop offset="1" stop-color="${depth}"/>`;
  // Place the same flashlight against each silhouette's lower-right edge.
  const [lampX, lampY] = ({gosh:[76,88], lumi:[66,84], ember:[76,88], jack:[88,88], hex:[76,97]} as const)[characterId];
  const nightShade = characterId === 'gosh' ? '#292e3e' : mixHex(person.darkPastel, '#18181B', .2);
  const nightMiddle = characterId === 'gosh' ? '#424451' : person.darkPastel;
  const nightWarm = characterId === 'gosh' ? '#857b73' : mixHex(person.darkPastel, '#eab566', .45);
  const defs = `<defs><linearGradient id="${bodyId}" x1="0%" y1="0%" x2="100%" y2="100%">${bodyStops}</linearGradient>${night ? `<linearGradient id="${lightId}" gradientUnits="userSpaceOnUse" x1="84" y1="84" x2="-35" y2="-50"><stop stop-color="#ffe4a0" stop-opacity=".42"/><stop offset=".55" stop-color="#edd1a4" stop-opacity=".13"/><stop offset="1" stop-color="#ddd9f2" stop-opacity="0"/></linearGradient><filter id="${spillBlurId}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4"/></filter><radialGradient id="${underId}" gradientUnits="userSpaceOnUse" cx="${lampX + 10.6}" cy="${lampY + 18}" r="79.1"><stop stop-color="#ffe5a3"/><stop offset=".36" stop-color="#eab566"/><stop offset=".62" stop-color="${nightWarm}"/><stop offset=".86" stop-color="${nightMiddle}"/><stop offset="1" stop-color="${nightShade}"/></radialGradient></defs>` : '</defs>'}`;
  const nightScene = night ? `<path class="brand-night-spill"${lampX === 76 && lampY === 88 ? '' : ` transform="translate(${lampX - 76} ${lampY - 88})"`} d="M84 86Q10 52-70-11L-30-70Q30-1 91 78Z" fill="url(#${lightId})" filter="url(#${spillBlurId})"/>${theme === 'auto' ? `<path class="brand-body brand-night-normal-body" data-brand-part="body" d="${person.body}" fill="url(#${bodyId})" stroke="none"/>` : ''}<path class="brand-body brand-night-under-body" data-brand-part="body" d="${person.body}" fill="url(#${underId})" stroke="none"/>` : `<path class="brand-body" data-brand-part="body" d="${person.body}" fill="${paint}" stroke="${variant === 'filled' ? 'none' : 'currentColor'}" stroke-width="${stroke.body}"/>`;
  const lamp = night ? `<g class="brand-night-only" transform="translate(${lampX} ${lampY}) rotate(-38) scale(.45)"><path d="M3 9Q3 4 8 4H34Q39 4 39 9L35 45Q35 52 28 52H12Q5 52 5 45Z" fill="#E8A33C"/><path d="M29 7h8l-3 38q0 6-7 6h-5Z" fill="#CA7827"/><path d="M0 0Q19-9 42 0V11H0Z" fill="#F6C465"/><ellipse cx="21" cy="0" rx="20" ry="6" fill="#FFE9AD"/><rect x="13" y="23" width="15" height="5" rx="2.5" fill="#B86B26"/></g>` : '';
  const title = label ? `<title id="${id}-title">${escapeXml(label)}</title>` : '';
  const animation = animated ? `<style>${(partMotion.embeddedSVGstyle as Record<Character,string>)[characterId]}</style>` : '';
  const fillVars = theme === 'auto' ? `--brand-character-highlight:${highlight};--brand-character-paint:${lightColor};--brand-character-depth:${depth};--brand-character-pastel:${lightColor};` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${night && !portrait ? '-80 -70 240 210' : '0 0 120 120'}" class="gosh-svg" data-character="${characterId}" data-emotion="${emotion}" data-brand-theme="${theme}" data-brand-night="${night}" data-brand-night-frame="${portrait ? 'portrait' : 'scene'}" ${label ? `role="img" aria-labelledby="${id}-title"` : 'aria-hidden="true"'} style="color:${night ? '#24232c' : color};${fillVars}">${title}${animation}${defs}<g class="brand-svg-drawing" data-character="${characterId}" stroke-linecap="round" stroke-linejoin="round">${nightScene}<g class="brand-face-motion" data-emotion="${emotion}"><g class="brand-face-tilt" ${emotion === 'working' ? 'transform="rotate(-4 60 58)"' : ''}><g class="brand-face" transform="${faceTransform}"${night ? ' color="#24232c"' : ''}><g class="brand-face-reaction">${faceMarkup}</g></g></g></g>${lamp}</g></svg>`;
}
export function ogAssetPath(path: string, theme: 'light' | 'dark' = 'light') {
  const normalized = path.replace(/\/+$/, '') || '/';
  if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(normalized)) return `/brand/og/home-${theme}.png`;
  return `/brand/og/${normalized === '/' ? 'home' : normalized.slice(1).replaceAll('/', '--')}-${theme}.png`;
}
