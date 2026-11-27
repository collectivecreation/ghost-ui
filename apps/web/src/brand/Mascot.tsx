import {useState} from 'react';
import {SiteLink as Link} from '../website/SiteLink';
import {Banner} from '@/components/ui/banner';
import {Button} from '@/components/ui/button';
import {characters, type Character} from './model';
import {Mascot} from './MascotFigure';
export {Mascot} from './MascotFigure';
import './brand.css';

function useGoshReaction() {
  const [happy, setHappy] = useState(false);
  const [gesture, setGesture] = useState(false);
  const [generation, setGeneration] = useState(0);
  function greet(animate = true) {
    setHappy(true);
    setGesture(animate);
    setGeneration(value => value + 1);
  }
  function reset() { setHappy(false); setGesture(false); }
  return {happy, gesture, generation, greet, reset};
}

export function GoshHello({size = 208, night = false}: {size?: number; night?: boolean}) {
  const {happy, gesture, generation, greet, reset} = useGoshReaction();
  return <Button variant="ghost" className="brand-hello brand-reactive" aria-label="Say hello to Gosh" data-happy={happy} onPointerLeave={reset} onBlur={reset} onClick={event => greet(event.detail > 0 && !night)}><Mascot key={generation} className={happy && gesture ? 'brand-purpose-media brand-purpose-media--success' : ''} size={size} emotion={happy ? 'quiet' : 'rest'} variant="filled" night={night} float={!night && (!happy || gesture)} /></Button>;
}

export function BrandHomeLink({className, size = 36, markOnly = false, mark}: {className?: string; size?: number; markOnly?:boolean; mark?:React.ReactNode} = {}) {
  return <Link to="/" className={`web-brand brand-home-link brand-reactive ${className ?? ''}`} aria-label="Ghost UI home"><span className="gosh-logo">{mark ?? <Mascot size={size} emotion="rest" variant="filled" float />}{!markOnly && <span className="gosh-logo-type">ghost <span className="gosh-logo-ui">ui</span></span>}</span></Link>;
}

export function BrandLogo({size = 26, mark = true}: {size?: number; mark?: boolean}) {
  return <span className="gosh-logo">{mark ? <Mascot size={size} variant="filled" float={false} /> : null}<span className="gosh-logo-type">ghost <span className="gosh-logo-ui">ui</span></span></span>;
}

export function CharacterLegend({character, title, id, children}: {character: Character; title?: string; id?: string; children: React.ReactNode}) {
  const [hovered, setHovered] = useState(false);
  return <Banner id={id} role="note" width="fill" className="brand-legend"
    onMouseEnter={() => setHovered(window.matchMedia('(hover: hover) and (pointer: fine)').matches)}
    onMouseLeave={() => setHovered(false)}
    style={hovered ? {background: `light-dark(${characters[character].pastel}, ${characters[character].darkPastel})`} : undefined}
    icon={<Mascot character={character} size={32} variant={hovered ? 'outline' : 'filled'} float />}
    title={title ?? characters[character].legendLabel}>{children}</Banner>;
}
