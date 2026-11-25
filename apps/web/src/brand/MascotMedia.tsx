import {Mascot} from './MascotFigure';
import {emotionUsage, type MascotPurpose} from './emotion-usage';
import type {Character, CharacterVariant} from './model';

export function MascotMedia({purpose, character, size = 112, variant = 'filled', animate = true}: {
  purpose: MascotPurpose; character?: Character; size?: number; variant?: CharacterVariant; animate?: boolean;
}) {
  const usage = emotionUsage[purpose];
  const moving = animate && size >= 48;
  return <Mascot character={character ?? usage.character} emotion={usage.emotion} size={size} variant={variant} float={moving} className={`brand-purpose-media brand-purpose-media--${purpose}${moving ? '' : ' brand-purpose-media--static'}`} />;
}
