import {useEffect, useId, useRef, useState, type CSSProperties} from 'react';
import {mascotSvg, strokeFor, type Character, type MascotOptions} from './model';
import './mascot.css';
import './mascot-part-motion.css';
import './mascot-media.css';

interface MascotProps extends MascotOptions {character?: Character; float?: boolean; className?: string}

export function Mascot({character = 'gosh', size = 160, float = true, className = '', ...options}: MascotProps) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [moving, setMoving] = useState(false);
  const [darkTheme, setDarkTheme] = useState(false);
  useEffect(() => {
    if (options.variant !== 'filled' || options.theme === 'light') return;
    const root = document.documentElement;
    const update = () => setDarkTheme(root.dataset.theme === 'dark' || root.classList.contains('dark'));
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, {attributes:true, attributeFilter:['data-theme', 'class']});
    return () => observer.disconnect();
  }, [options.variant, options.theme]);
  useEffect(() => {
    if (!float || !ref.current) return;
    let visible = false;
    const update = () => setMoving(visible && !document.hidden);
    const observer = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(entries => {visible = entries[0]?.isIntersecting ?? false; update();});
    if (observer) observer.observe(ref.current); else {visible = true; update();}
    document.addEventListener('visibilitychange', update);
    return () => {observer?.disconnect(); document.removeEventListener('visibilitychange', update);};
  }, [float]);
  const night = options.night || (options.variant === 'filled' && (options.theme === 'dark' || (options.theme !== 'light' && darkTheme)) ? 'portrait' : false);
  const stroke = strokeFor(Math.max(size, 32));
  const viewBoxScale = night === true ? 2 : 1;
  const style = {
    width: size,
    height: size,
    '--brand-eye-stroke': stroke.eye * viewBoxScale,
    '--brand-outline-stroke': stroke.body * viewBoxScale,
  } as CSSProperties;
  return <span ref={ref} className={`brand-mascot brand-reactive ${float ? 'brand-float' : ''} ${className}`} data-moving={moving} data-character={character} style={style} dangerouslySetInnerHTML={{__html: mascotSvg(character, {...options, night, size, id})}} />;
}

