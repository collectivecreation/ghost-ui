"use client";

import * as React from 'react'
import { useState, useEffect } from 'react'
import { Button } from './button'
import { Dialog } from './dialog'
import { Tabs } from './tabs'
import { Link } from './link'
import { Progress, useProgressTimer } from './progress'
import { Kbd } from './kbd'
import { cn } from '@/lib/utils'
import './postcard.css'

export type ImageEffectPreset = 'none' | 'misty' | 'vintage'
export type CardFace = 'front' | 'back'
export type PostcardAppearance = 'subtle' | 'ghost'
/** @deprecated Use subtle/ghost; progress belongs to playback. */
export type PostcardVariant = PostcardAppearance | 'primary' | 'progress'

export interface PostcardFrontData {
  imageSrc: string
  imageAlt?: string
  imageEffect?: ImageEffectPreset
  quote?: string
  caption?: string
  captionHref?: string
}

export interface PostcardBackData {
  /** Letter introduction. */
  header?: React.ReactNode
  message?: React.ReactNode[]
  /** Closing thought, set apart in italics. */
  closing?: React.ReactNode
  signature?: string
  senderLocation?: string
  /** Static sender date, e.g. "21 May 2026". Overrides the live clock. */
  senderDate?: string
  /** Static sender time, e.g. "03:01 PM". Overrides the live clock. */
  senderTime?: string
  /**
   * IANA timezone for the live sender clock, e.g. "America/Los_Angeles".
   * Used when `senderDate`/`senderTime` are not provided (or when
   * `senderLiveTime` is true). Ticks every second.
   */
  senderTimeZone?: string
  /** Override for the GMT label next to the sender time, e.g. "GMT-7". */
  senderGmt?: string
  /** Force the live clock on/off. Defaults to on when `senderTimeZone` is set without static date/time. */
  senderLiveTime?: boolean
  receiverLocation?: string
  stampSrc?: string
  stampAlt?: string
}

function getGmtOffsetLabel(timeZone: string, at: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
      hour: 'numeric',
    }).formatToParts(at)
    const raw = parts.find((part) => part.type === 'timeZoneName')?.value ?? ''
    const match = raw.match(/GMT([+-]?)(\d{1,2})(?::(\d{2}))?/)
    if (!match) return raw || 'GMT'
    const sign = match[1] === '-' ? '-' : '+'
    const hours = String(parseInt(match[2], 10))
    const minutes = match[3] && match[3] !== '00' ? `:${match[3]}` : ''
    return `GMT${sign}${hours}${minutes}`
  } catch {
    return 'GMT'
  }
}

function useLiveSenderDateTime(
  timeZone: string | undefined,
  enabled: boolean,
): { date: string; time: string; gmt: string } {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    if (!enabled || !timeZone) return
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [enabled, timeZone])

  if (!enabled || !timeZone || !now) return { date: '', time: '', gmt: '' }

  try {
    return {
      date: now.toLocaleDateString('en-GB', {
        timeZone,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      time: now.toLocaleTimeString('en-US', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }),
      gmt: getGmtOffsetLabel(timeZone, now),
    }
  } catch {
    return { date: '', time: '', gmt: '' }
  }
}

function usePrefersReducedMotion(enabled: boolean): boolean {
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
    if (!enabled) { setReduced(true); return }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
    const handler = (event: MediaQueryListEvent) => setReduced(event.matches)
    query.addEventListener('change', handler)
    return () => query.removeEventListener('change', handler)
  }, [enabled])
  return reduced
}

const EFFECT_FILTERS: Record<ImageEffectPreset, string> = {
  none: '',
  misty: 'saturate(0.82) contrast(0.92) brightness(1.05)',
  vintage: 'saturate(0.82) contrast(0.92)',
}

const EFFECT_OVERLAYS: Record<ImageEffectPreset, React.CSSProperties | null> = {
  none: null,
  misty: {
    background: 'linear-gradient(180deg, var(--color-media-mist-start) 0%, var(--color-media-mist-end) 100%)',
    mixBlendMode: 'overlay',
  },
  vintage: {
    background: 'linear-gradient(180deg, color-mix(in srgb, var(--postcard-ink) 3%, transparent) 0%, color-mix(in srgb, var(--postcard-ink) 44%, transparent) 100%)',
  },
}

export interface PostcardRootProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: PostcardAppearance
  defaultFace?: CardFace
  activeFace?: CardFace
  onFaceChange?: (face: CardFace) => void
  interactive?: boolean
  /** Opt in to automatic flipping. Manual by default. */
  autoplay?: boolean
  autoplayInterval?: number
  /** The same clock can paint the tabs or the active face. */
  progress?: 'tabs' | 'background'
  /** Scoped to keyboard focus inside this postcard. An empty string disables it. */
  flipKey?: string
}

export interface PostcardProps extends Omit<PostcardRootProps, 'children' | 'variant'> {
  variant?: PostcardVariant
  front?: PostcardFrontData
  back?: PostcardBackData
  /** Show segmented tabs; false uses a flip button when interactive. */
  showSwitcher?: boolean
  isExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
}

interface PostcardState {
  face: CardFace
  faces: CardFace[]
  variant: PostcardAppearance
  interactive: boolean
  select: (face: CardFace, manual?: boolean) => void
  flipKey: string
  autoplay: boolean
  paused: boolean
  resume: () => void
  pause: () => void
  progress: 'tabs' | 'background'
  percent: number
  tabs: boolean
}
const PostcardContext = React.createContext<PostcardState | null>(null)

function hasPart(children: React.ReactNode, part: React.ElementType): boolean {
  return React.Children.toArray(children).some(child => {
    if (!React.isValidElement(child)) return false
    const props = child.props as { front?: PostcardFrontData; back?: PostcardBackData; children?: React.ReactNode; mode?: string }
    if (child.type === React.Fragment) return hasPart(props.children, part)
    if (child.type !== part) return false
    return part === PostcardSwitcher ? props.mode !== 'button' : Boolean(props.front || props.back || React.Children.toArray(props.children).length)
  })
}

const POSTCARD_CONTROLS = '.ui-postcard-message[tabindex="0"],a,button,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="link"],[role="slider"],[role="switch"],[role="checkbox"]'

const PostcardRoot = React.forwardRef<HTMLDivElement, PostcardRootProps>(function PostcardRoot({
  children, variant = 'subtle', defaultFace = 'front', activeFace, onFaceChange,
  interactive = true, autoplay = false, autoplayInterval = 8000, progress = 'tabs',
  flipKey = 'f', className, onClick, onClickCapture, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture, onPointerLeave, onDragStart, onKeyDown, onKeyDownCapture, onPointerDownCapture, onMouseEnter, onMouseLeave, onFocusCapture, tabIndex, ...props
}, ref) {
  const swipe = React.useRef<{ id: number; x: number; y: number; time: number; claimed: boolean } | null>(null)
  const suppressClick = React.useRef(false)
  const [swiping, setSwiping] = useState(false)
  const clearSwipe = () => { swipe.current = null; setSwiping(false) }
  const [internalFace, setInternalFace] = useState(defaultFace)
  const [hovered, setHovered] = useState(false)
  const [paused, setPaused] = useState<false | 'focus' | 'manual'>(false)
  const [hidden, setHidden] = useState(false)
  const [keyboard, setKeyboard] = useState(false)
  const reducedMotion = usePrefersReducedMotion(autoplay)
  const faces: CardFace[] = []
  if (hasPart(children, PostcardFront)) faces.push('front')
  if (hasPart(children, PostcardBack)) faces.push('back')
  const requested = activeFace ?? internalFace
  const face = faces.includes(requested) ? requested : faces[0] ?? 'front'
  const select = (next: CardFace, manual = true) => {
    if (!interactive || !faces.includes(next)) return
    if (next === face) return
    if (manual) setPaused(previous => previous === 'focus' ? false : previous)
    if (activeFace === undefined) setInternalFace(next)
    onFaceChange?.(next)
  }
  useEffect(() => {
    if (!autoplay) return
    const update = () => setHidden(document.hidden)
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [autoplay])
  const running = autoplay && interactive && faces.length === 2 && !reducedMotion
  const percent = useProgressTimer({ active: running, paused: Boolean(paused) || hovered || hidden || swiping,
    duration: Number.isFinite(autoplayInterval) ? Math.max(1000, autoplayInterval) : 8000,
    resetKey: face, onComplete: () => select(face === 'front' ? 'back' : 'front', false) })
  const state: PostcardState = { face, faces, variant,
    interactive, select, flipKey, autoplay: running, paused: Boolean(paused), resume: () => setPaused(false),
    pause: () => setPaused('manual'), progress, percent, tabs: interactive && faces.length === 2 && hasPart(children, PostcardSwitcher) }
  if (!faces.length) return null
  return <PostcardContext.Provider value={state}>
    <Tabs.Root ref={ref} {...props} value={face} onValueChange={value => select(value as CardFace)} size="sm"
      tabIndex={tabIndex ?? -1}
      data-keyboard={keyboard || undefined}
      data-swipe={interactive && faces.length === 2 || undefined}
      data-ui-postcard="" data-face={face} data-autoplay={running || undefined} data-paused={Boolean(paused) || hovered || hidden || swiping || undefined}
      className={cn('ui-postcard-root', className)}
      onMouseEnter={event => { onMouseEnter?.(event); if (!event.defaultPrevented) setHovered(true) }}
      onMouseLeave={event => { onMouseLeave?.(event); if (!event.defaultPrevented) setHovered(false) }}
      onFocusCapture={event => { onFocusCapture?.(event); if (autoplay && !event.defaultPrevented) setPaused(previous => previous || 'focus') }}
      onClickCapture={event => {
        if (suppressClick.current && event.detail !== 0) {
          event.preventDefault()
          event.stopPropagation()
          suppressClick.current = false
          return
        }
        onClickCapture?.(event)
      }}
      onDragStart={event => { onDragStart?.(event); if (swipe.current) event.preventDefault() }}
      onPointerMove={event => {
        onPointerMove?.(event)
        const start = swipe.current
        if (!start || event.pointerId !== start.id) return
        if (event.defaultPrevented || !interactive || faces.length < 2) { clearSwipe(); return }
        const x = Math.abs(event.clientX - start.x)
        const y = Math.abs(event.clientY - start.y)
        if (!start.claimed && y > 10 && y >= x) { suppressClick.current = true; clearSwipe(); return }
        if (!start.claimed && x > 10 && x > y) {
          start.claimed = true
          suppressClick.current = true
          event.currentTarget.setPointerCapture(event.pointerId)
        }
      }}
      onPointerUp={event => {
        onPointerUp?.(event)
        const start = swipe.current
        if (!start || event.pointerId !== start.id) return
        clearSwipe()
        const x = Math.abs(event.clientX - start.x)
        const y = Math.abs(event.clientY - start.y)
        const elapsed = Math.max(1, event.timeStamp - start.time)
        if (!event.defaultPrevented && start.claimed && x > y && (x >= 40 || (x >= 12 && x / elapsed >= 0.5))) {
          event.currentTarget.focus({ preventScroll: true })
          select(face === 'front' ? 'back' : 'front')
        }
      }}
      onPointerLeave={event => { onPointerLeave?.(event); if (swipe.current?.id === event.pointerId && !swipe.current.claimed) clearSwipe() }}
      onPointerCancel={event => { onPointerCancel?.(event); if (swipe.current?.id === event.pointerId) clearSwipe() }}
      onLostPointerCapture={event => { onLostPointerCapture?.(event); if (swipe.current?.id === event.pointerId) clearSwipe() }}
      onClick={event => {
        onClick?.(event)
        const target = event.target as Element
        if (event.defaultPrevented || !interactive || faces.length < 2 || !target.closest('.ui-postcard-flip-face') || target.closest(POSTCARD_CONTROLS)) return
        event.currentTarget.focus({ preventScroll: true })
        setKeyboard(false)
        select(face === 'front' ? 'back' : 'front')
      }}
      onPointerDownCapture={event => {
        onPointerDownCapture?.(event)
        if (!event.isPrimary) { clearSwipe(); return }
        clearSwipe()
        suppressClick.current = false
        if (event.defaultPrevented) return
        setKeyboard(false)
        const target = event.target as Element
        if (!interactive || faces.length < 2 || event.button !== 0 || !target.closest('.ui-postcard-flip-face') || target.closest(POSTCARD_CONTROLS)) return
        swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, claimed: false }
        setSwiping(true)
      }}
      onKeyDownCapture={event => { onKeyDownCapture?.(event); if (!event.defaultPrevented) setKeyboard(true) }}
      onKeyDown={event => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.repeat || event.altKey || event.ctrlKey || event.metaKey || !interactive || faces.length < 2) return
        if ((event.target as Element).closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),.ui-postcard-message[tabindex="0"]')) return
        const key = event.key.toLowerCase()
        const next = key === 'f' ? 'front' : key === 'b' ? 'back'
          : event.key === 'ArrowLeft' || event.key === 'ArrowRight' || (flipKey && key === flipKey.toLowerCase()) ? face === 'front' ? 'back' : 'front' : null
        if (next) {
          event.preventDefault()
          if ((event.target as Element).closest('.ui-postcard-flip-face')) event.currentTarget.focus({ preventScroll: true })
          select(next)
        }
      }}>
      {children}
    </Tabs.Root>
  </PostcardContext.Provider>
})

interface FaceProps extends React.HTMLAttributes<HTMLDivElement> { face: CardFace; variant?: PostcardVariant }
const Face = React.forwardRef<HTMLDivElement, FaceProps>(function Face({ face, variant, children, className, ...props }, ref) {
  const state = React.useContext(PostcardContext)
  const active = !state || state.face === face
  const content = <>{state?.progress === 'background' && state.autoplay && active &&
    <Progress.Background variant="card" active={false} value={state.percent} max={100} className="ui-postcard-background-progress" aria-hidden="true" />}{children}</>
  const appearance = variant === 'ghost' ? 'ghost' : variant ? 'subtle' : state?.variant ?? 'subtle'
  const classes = cn('ui-postcard', `ui-postcard-${face}`, state && 'ui-postcard-flip-face', face === 'back' && 'ui-postcard-flip-back', !active && 'ui-postcard-face-hidden', className)
  return state ? <Tabs.Panel ref={ref} value={face} keepMounted tabIndex={active ? 0 : -1} {...props} data-ui-postcard="" data-variant={appearance}
    role={state.tabs ? 'tabpanel' : 'group'} inert={!active} aria-hidden={!active} aria-label={props['aria-label'] ?? `${face === 'front' ? 'Front' : 'Back'} of postcard`}
    className={classes}>{content}</Tabs.Panel>
    : <div ref={ref} data-ui-postcard="" data-variant={appearance} className={classes} {...props}>{content}</div>
})

export interface PostcardStampProps extends React.HTMLAttributes<HTMLDivElement> { src: string; alt?: string }
export const PostcardStamp = React.forwardRef<HTMLDivElement, PostcardStampProps>(function PostcardStamp({ src, alt = 'Stamp', className, ...props }, ref) {
  return <div ref={ref} data-ui-postcard="" className={cn('ui-stamp-wrap', className)} {...props}><div data-ui-postcard="" className="ui-stamp"><span className="ui-stamp-image"><img src={src} alt={alt} /></span></div></div>
})
export interface PostcardFrontProps extends React.HTMLAttributes<HTMLDivElement> { front?: PostcardFrontData; variant?: PostcardVariant }
export const PostcardFront = React.forwardRef<HTMLDivElement, PostcardFrontProps>(function PostcardFront({ front, children, className, variant, ...props }, ref) {
  if (children != null || !front) return children == null ? null : <Face ref={ref} face="front" className={className} variant={variant} {...props}>{children}</Face>
  const { imageSrc, imageAlt = '', imageEffect = 'vintage', quote, caption, captionHref } = front
  return (
    <Face ref={ref} face="front" className={className} variant={variant} {...props}>
      <div className="ui-postcard-photo">
        <img src={imageSrc} alt={imageAlt} draggable={false} style={{ filter: EFFECT_FILTERS[imageEffect] || undefined }} />
        {EFFECT_OVERLAYS[imageEffect] && <div className="ui-postcard-photo-effect" style={EFFECT_OVERLAYS[imageEffect]!} aria-hidden="true" />}
      </div>
      <div className="ui-postcard-front-copy">
        {quote && <p className="ui-postcard-quote">{quote}</p>}
        {caption && (captionHref
          ? <Link underline="none" className="ui-postcard-caption" href={captionHref} target="_blank" rel="noopener noreferrer">{caption}</Link>
          : <span className="ui-postcard-caption">{caption}</span>)}
      </div>
    </Face>
  )
})

export interface PostcardBackProps extends React.HTMLAttributes<HTMLDivElement> { back?: PostcardBackData; variant?: PostcardVariant }
export const PostcardBack = React.forwardRef<HTMLDivElement, PostcardBackProps>(function PostcardBack({ back, children, className, variant, ...props }, ref) {
  // Call hooks even when the caller adds or removes back data after mount.
  const useLiveClock = back?.senderLiveTime ?? (back?.senderTimeZone != null && back.senderDate == null && back.senderTime == null)
  const live = useLiveSenderDateTime(back?.senderTimeZone, useLiveClock)
  const [expanded, setExpanded] = useState(false)
  const messageId = React.useId()
  if (!back && children == null) return null
  back ??= {}
  const { header, message = [], closing, signature, senderLocation, receiverLocation, stampSrc, stampAlt } = back
  const senderDate = back.senderDate ?? live.date
  const senderTime = back.senderTime ?? live.time
  const senderGmt = back.senderGmt ?? (useLiveClock ? live.gmt : undefined)
  const hasAddress = Boolean(stampSrc || senderLocation || senderDate || senderTime || receiverLocation)
  return (
    <Face ref={ref} face="back" className={className} variant={variant} {...props}>
      {children ?? <div className="ui-postcard-back-grid" data-address={hasAddress || undefined}>
        <div className="ui-postcard-letter" data-expanded={expanded || undefined}>
          <div className="ui-postcard-message" id={messageId} tabIndex={expanded ? 0 : undefined}>
            {header && <div className="ui-postcard-header">{header}</div>}
            {message.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            {closing && <p className="ui-postcard-closing">{closing}</p>}
            {signature && <p className="ui-postcard-signature">{signature}</p>}
          </div>
        </div>
        <button type="button" className="ui-postcard-toggle" aria-expanded={expanded} aria-controls={messageId} onClick={() => setExpanded(value => !value)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
        {hasAddress && <aside className="ui-postcard-back-side" aria-label="Postcard address">
          {stampSrc && <PostcardStamp src={stampSrc} alt={stampAlt} />}
          <div className="ui-postcard-address-fields">
            {(senderLocation || senderDate || senderTime) && <div className="ui-postcard-address-block">
              {[senderLocation, senderDate].filter(Boolean).map((line, index) => <div className="ui-postcard-address-row" key={index}>
                {index === 0 && <span className="ui-postcard-address-label">From</span>}
                <div className="ui-postcard-address-line">{line}</div>
              </div>)}
              {senderTime && <div className="ui-postcard-address-row ui-postcard-address-time"><div className="ui-postcard-address-line">{`${senderTime}${senderGmt ? ` · ${senderGmt}` : ''}`}</div></div>}
            </div>}
            {receiverLocation && <div className="ui-postcard-address-block">
              <div className="ui-postcard-address-row"><span className="ui-postcard-address-label">To</span><div className="ui-postcard-address-line">{receiverLocation}</div></div>
            </div>}
          </div>
        </aside>}
      </div>}
    </Face>
  )
})

export interface PostcardSwitcherProps extends React.HTMLAttributes<HTMLDivElement> { mode?: 'tabs' | 'button' }
export const PostcardSwitcher = React.forwardRef<HTMLDivElement, PostcardSwitcherProps>(function PostcardSwitcher({ mode = 'tabs', className, ...props }, ref) {
  const state = React.useContext(PostcardContext)
  const pointerWasPaused = React.useRef<boolean | null>(null)
  if (!state || !state.interactive || state.faces.length < 2) return null
  return <div ref={ref} className={cn('postcard-switcher', className)} {...props}>
    {mode === 'tabs' ? <Tabs.List aria-label="Postcard face" activateOnFocus>{state.faces.map(face =>
      <Tabs.Tab key={face} value={face} aria-label={face === 'front' ? 'Front' : 'Back'} progress={state.autoplay && state.progress === 'tabs' && face === state.face ? state.percent : undefined}>
        {face === 'front' ? 'Front' : 'Back'}
        <Kbd variant="outline" size="sm">{face === 'front' ? 'F' : 'B'}</Kbd>
      </Tabs.Tab>)}</Tabs.List> : <Button size="sm" variant="subtle" onClick={() => state.select(state.face === 'front' ? 'back' : 'front')}>
        Flip<Kbd variant="outline" size="sm">{state.flipKey && state.flipKey.toLowerCase() !== 'f' ? state.flipKey.toUpperCase() : state.face === 'front' ? 'B' : 'F'}</Kbd>
      </Button>}
    {state.autoplay && <Button size="sm" variant="subtle"
      onPointerDown={() => { pointerWasPaused.current = state.paused }}
      onPointerCancel={() => { pointerWasPaused.current = null }}
      onPointerLeave={() => { pointerWasPaused.current = null }}
      onClick={event => {
        // Focus can change Pause to Resume between pointer-down and click.
        const resume = event.detail ? pointerWasPaused.current ?? state.paused : state.paused
        pointerWasPaused.current = null
        if (resume) state.resume(); else state.pause()
      }}>{state.paused ? 'Resume' : 'Pause'}</Button>}
  </div>
})

const PostcardView = React.forwardRef<HTMLDivElement, PostcardProps>(function Postcard({
  front, back, showSwitcher = true, isExpanded = false, onExpandedChange,
  activeFace: controlledFace, defaultFace = 'front', onFaceChange, autoplay,
  variant = 'subtle', progress, ...props
}, ref) {
  const [face, setFace] = useState(defaultFace)
  const activeFace = controlledFace ?? face
  const changeFace = (next: CardFace) => { if (controlledFace === undefined) setFace(next); onFaceChange?.(next) }
  if (!front && !back) return null
  const faces = <>{front && <PostcardFront front={front} />}{back && <PostcardBack back={back} />}</>
  return <>
    <PostcardRoot ref={ref} {...props} variant={variant === 'ghost' ? 'ghost' : 'subtle'} progress={progress ?? (variant === 'progress' ? 'background' : 'tabs')} activeFace={activeFace} onFaceChange={changeFace}
      autoplay={!isExpanded && (autoplay ?? variant === 'progress')}>
      {faces}<PostcardSwitcher mode={showSwitcher ? 'tabs' : 'button'} />
    </PostcardRoot>
    <Dialog.Root open={isExpanded} onOpenChange={onExpandedChange}>
      <Dialog.Portal><Dialog.Backdrop /><Dialog.Viewport><Dialog.Popup className="ui-postcard-expanded">
        <Dialog.Title className="ui-postcard-dialog-title">Postcard</Dialog.Title>
        <PostcardRoot {...props} variant="subtle" activeFace={activeFace} onFaceChange={changeFace}>{faces}<PostcardSwitcher /></PostcardRoot>
        <Dialog.Footer><Dialog.Close render={<Button size="sm" variant="subtle" />}>Close<Kbd>Esc</Kbd></Dialog.Close></Dialog.Footer>
      </Dialog.Popup></Dialog.Viewport></Dialog.Portal>
    </Dialog.Root>
  </>
})

export const Postcard = Object.assign(PostcardView, { Root: PostcardRoot, Front: PostcardFront, Back: PostcardBack, Stamp: PostcardStamp, Switcher: PostcardSwitcher })
export { PostcardRoot }
