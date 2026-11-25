import {Mascot} from './Mascot';
import type {Character, CharacterVariant} from './model';

/** Canonical character art with quiet idle motion and a static reduced-motion fallback. */
export function MascotMotion({character='gosh', size=144, variant='filled', night=false, emotion='rest'}: {
  character?: Character; size?: number; variant?: CharacterVariant; night?: boolean; emotion?: import('./model').Emotion;
}) {
  return <Mascot character={character} size={size} variant={variant} night={night} theme={night ? 'dark' : 'auto'} emotion={emotion} />;
}
