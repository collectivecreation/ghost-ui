import {DocHeading} from '../docs/DocHeading';
import {PageCopy} from '../website/PageCopy';
import {brandMarkdown} from './brand-markdown';
import {Snippet} from '@/components/ui/snippet';
import {ButtonGroup, ButtonGroupSeparator} from '@/components/ui/button-group';
import {DropdownMenu} from '@/components/ui/dropdown-menu';
import {MdxLink} from '../components/mdx';
import {useEffect, useRef, useState, type ReactNode} from 'react';
import {Tabs} from '@/components/ui/tabs';
import {Button, IconButton} from '@/components/ui/button';
import {LayerCard} from '@/components/ui/layer-card';
import {Collapsible} from '@/components/ui/collapsible';
import {Table} from '@/components/ui/table';
import {ArrowRight, ChevronDown, Download, Play} from 'lucide-react';
import type {TableOfContentsItem} from '../docs/TableOfContents';
import {BrandLogo, CharacterLegend, GoshHello, Mascot} from './Mascot';
import {MascotMotion} from './MascotMotion';
import {brandPages, characterNames, characters, emotions, ogAssetPath, type Character, type CharacterVariant} from './model';
import {GuidePage} from '../website/GuidePage';
import {emotionUsage, parkedEmotions, type MascotPurpose} from './emotion-usage';
import {MascotMedia} from './MascotMedia';

function BrandLayout({path, intro, children, items}: {path: typeof brandPages[number]['path']; intro: ReactNode; children: ReactNode; items: TableOfContentsItem[]}) {
  const [paused, setPaused] = useState(false);
  const introRef = useRef<HTMLDivElement>(null);
  const [markdown, setMarkdown] = useState('');
  useEffect(() => {const article = introRef.current?.closest('article');if(article) setMarkdown(brandMarkdown(article));}, [path, intro, children]);
  const index = brandPages.findIndex(page => page.path === path);
  const page = brandPages[index];
  const adjacent = (offset: number) => brandPages[index + offset];
  const previous = adjacent(-1);
  const next = adjacent(1);
  const actions = {markdown,pageUrl:path,markdownUrl:`/brand/pages/${index === 0 ? 'guidelines' : index === 1 ? 'characters' : 'assets'}.md`,title:page.label,source:{path:'apps/web/src/brand/BrandPages.tsx'},previous:previous && {label:previous.label,href:previous.path},next:next && {label:next.label,href:next.path}};
  return <GuidePage slug={path.slice(1)} title={page.label} description={page.description} toc={items} customIntro={<><div ref={introRef}>{intro}</div><div className="brand-page-actions"><PageCopy actions={actions} /><Button variant="ghost" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? 'Resume Spirit motion' : 'Reduce motion'}</Button></div></>} rootProps={{className:'brand-page', 'data-motion-paused':paused ? 'true' : undefined}} actions={actions}>{children}</GuidePage>;
}
function Section({id, title, children}: {id: string; title: string; children: ReactNode}) {
  return <section className="brand-section" id={id} aria-labelledby={`${id}-heading`}><DocHeading id={`${id}-heading`} anchorId={id}>{title.replace(/\.$/, '')}</DocHeading>{children}</section>;
}
function DownloadButton({href, children, variant = 'solid'}: {href: string; children: ReactNode; variant?: 'solid' | 'subtle' | 'outline'}) {
  return <Button asChild variant={variant} size="sm" leadingIcon={<Download />}><a href={href} download>{children}</a></Button>;
}

function DownloadTable({label, rows}: {label: string; rows: {name: string; description: string; actions: ReactNode}[]}) {
  return <Table.Root layout="wrap" rowHeight="auto" cellPaddingInline={0} className="brand-download-table" tableProps={{'aria-label':label, role:'table'}}><Table.Header><Table.Row><Table.Head>Asset</Table.Head><Table.Head alignment="end">Downloads</Table.Head></Table.Row></Table.Header><Table.Body>{rows.map(row => <Table.Row key={row.name} role="row" hover={false}><Table.Head scope="row" role="rowheader" className="brand-download-name"><span>{row.name}</span><small>{row.description}</small></Table.Head><Table.Cell role="cell"><div className="brand-download-actions">{row.actions}</div></Table.Cell></Table.Row>)}</Table.Body></Table.Root>;
}

function CharacterDownloads({character}: {character: Character}) {
  const name = characters[character].name;
  return <ButtonGroup aria-label={`Download ${name}`}><DownloadButton href={`/brand/downloads/${character}-filled.svg`} variant="subtle">Pastel SVG</DownloadButton><ButtonGroupSeparator /><DropdownMenu.Root><DropdownMenu.Trigger render={<IconButton variant="subtle" size="icon-sm" icon={<ChevronDown />} aria-label={`More ${name} downloads`} />} /><DropdownMenu.Portal><DropdownMenu.Positioner align="end" sideOffset={6}><DropdownMenu.Popup aria-label={`${name} formats`}>{[['Outline SVG','outline.svg'],['Animated SVG','animated.svg'],['Lottie JSON','filled-motion.json']].map(([label,file]) => <DropdownMenu.LinkItem key={file} render={<a href={`/brand/downloads/${character}-${file}`} download />}><Download />{label}</DropdownMenu.LinkItem>)}</DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.Root></ButtonGroup>;
}

function Cast({variant = 'filled'}: {variant?: CharacterVariant}) {
  return <div className="brand-cast">{characterNames.map(id => <div className="brand-character-tile" key={id}><div className="brand-stage"><MascotMotion character={id} size={144} variant={variant} /></div><h3>{characters[id].name}</h3><p>{characters[id].role}</p></div>)}</div>;
}

const gestures = [
  {character:'gosh', label:'Gosh', action:'Say hello', motion:'hello'},
  {character:'lumi', label:'Lumi', action:'Glint', motion:'glint'},
  {character:'ember', label:'Ember', action:'Lift', motion:'lift'},
  {character:'jack', label:'Jack', action:'Bow', motion:'bow'},
  {character:'hex', label:'Hex', action:'Tip hat', motion:'tip'},
] as const;

function GestureCard({character, label, action, motion}: typeof gestures[number]) {
  const [run, setRun] = useState(0);
  return <LayerCard aria-label={`${label} gesture`} secondaryPlacement="bottom" className="brand-gesture-card"><LayerCard.Primary density="compact"><Mascot key={`${character}-${run}`} character={character} size={104} variant="filled" className={`brand-gesture brand-gesture--${motion}${run ? ' is-playing' : ''}`} /><span className="brand-gesture-name">{label}</span></LayerCard.Primary><LayerCard.Secondary><Button variant="outline" size="sm" className="brand-gesture-action" leadingIcon={<Play fill="currentColor" />} onClick={() => setRun(value => value + 1)}>{action}</Button></LayerCard.Secondary></LayerCard>;
}

function AssetCard({name, image, alt, downloads}: {name: string; image: string; alt: string; downloads: ReactNode}) {
  return <LayerCard aria-label={name} primarySurface="secondary" secondaryPlacement="bottom" className="brand-asset-card"><LayerCard.Primary className="brand-asset-art"><img src={image} alt={alt} loading="lazy" width={1200} height={630} /></LayerCard.Primary><LayerCard.Secondary><h3>{name}</h3>{downloads}</LayerCard.Secondary></LayerCard>;
}

const guidelineToc = [
  ['principles','Clear by default. Warm in the margins.'],['identity','One name. Three useful forms.'],['language','White space. Dark ink. A blue note.'],['family','Meet the Ghost UI Spirits.'],['editorial','A friend in the margin.'],['good-company','Built on thoughtful work.'],['assets','Ready for the next thing.'],
].map(([id,label]) => ({id,label:label.replace(/\.$/, '')}));
const characterToc = [
  ['characters','The five Spirits.'],['emotions','Small changes. Clear feelings.'],['motion','A gesture of their own.'],['night','A little light after dark.'],
].map(([id,label]) => ({id,label:label.replace(/\.$/, '')}));
const assetToc = [
  ['downloads','Take a copy.'],['character-assets','Spirit downloads.'],['social','A quiet first impression.'],['repository','A little company in the repository.'],['usage','Keep it considered.'],
].map(([id,label]) => ({id,label:label.replace(/\.$/, '')}));

export function BrandGuidelines() {
  return <BrandLayout path="/brand" items={guidelineToc} intro={<div className="brand-hero"><div><span className="brand-eyebrow">Ghost UI · Brand guidelines</span><DocHeading as="h1" id="overview">A quiet kind<br />of presence</DocHeading><p>Useful parts, a little warmth, and room for a product to feel like itself.</p></div><GoshHello size={224} /></div>}>
    <Section id="principles" title="Clear by default. Warm in the margins."><div className="brand-principles"><div><h3>Clear by default</h3><p>Plain words, a readable hierarchy, and one useful next step. Make the work feel easy to understand.</p></div><div><h3>Yours to shape</h3><p>Components that blend into their host. A quiet identity leaves room for your product to be itself.</p></div><div><h3>Warm in the margins</h3><p>A little company where it helps: a welcome, a useful hint, or a thank-you. Give the main task the room it needs.</p></div></div></Section>
    <Section id="identity" title="One name. Three useful forms."><div className="brand-signatures"><div className="brand-signature"><BrandLogo size={42} /><span className="brand-eyebrow">Full logo</span></div><div className="brand-signature"><BrandLogo mark={false} /><span className="brand-eyebrow">Logotype</span></div><div className="brand-signature"><Mascot size={72} float={false} variant="filled" theme="light" label="Ghost UI pastel logomark" /><span className="brand-eyebrow">Pastel logomark</span></div></div><p>The library is <strong>Ghost UI</strong>. Gosh is our host, pronounced like Josh. Static signatures lead with Gosh’s pastel color and keep his expression at ease. The home mark stays still and links home. Leave clear space around the signature and scale it uniformly.</p><DownloadButton href="/brand/downloads/ghost-ui-logo.svg">Download the primary logo SVG</DownloadButton></Section>
    <Section id="language" title="White space. Dark ink. A blue note."><div className="brand-type-sample">IBM Plex Sans.<br />Quietly considered.</div><p>Regular 400 throughout. Let size, color, and spacing do the work. Use blue sparingly, where an annotation or link helps someone find their way.</p><div className="brand-palette">{[['White','#FFFFFF'],['Paper','#FAFAFA'],['Ink','#18181B'],['Graphite','#525252'],['Rule','#E5E5E5'],['Note','#2355D6']].map(([name,color]) => <div className="brand-swatch" key={name}><span className="brand-color-sample" style={{background:color}} /><small>{name}</small><Snippet value={color} variant="inline" contentType="text" inlineCopy="floating" copyVisibility="hover" /></div>)}</div><p>Say what happened, what it means, and what to do next. Avoid fake urgency, blame, and a celebration before something has actually succeeded.</p></Section>
    <Section id="family" title="Meet the Ghost UI Spirits."><Cast /><p>Each Spirit has one outline and two resting eye strokes. Lumi is our original star. Ember keeps the single flame; Jack the soft scalloped gourd; Hex the folded tip. The family shares the same visible stroke weight.</p><Button asChild variant="text" trailingIcon={<ArrowRight />}><a href="/brand/characters">Meet Gosh and friends</a></Button></Section>
    <Section id="editorial" title="A friend in the margin."><CharacterLegend character="lumi"><h3>Another way to think about it</h3><p>A reference, a useful possibility, a spark worth following.</p></CharacterLegend><CharacterLegend character="jack"><h3>Made possible by good company</h3><p>Keep credits and attribution in the words. Jack adds a small thank-you beside them.</p></CharacterLegend><CharacterLegend character="hex" title="Also known as"><p>Hover card, Hovercard.</p><p>Hex adds optional reference detail, such as another name for the same component.</p></CharacterLegend><p>Documentation uses note callouts: a ghost Banner with a Spirit, a short label, and supporting text. Hex owns alias notes and reference details; Lumi offers ideas, Gosh gives tips, Ember suggests a next step, and Jack accompanies credits. Keep alias names separate from qualifications. These notes do not add a heading to the table of contents.</p><p>Use one Spirit where it adds meaning. Keep status, severity, accessible names, license notices, and next steps in text.</p></Section>
    <Section id="good-company" title="Built on thoughtful work."><CharacterLegend character="jack"><p>Our thanks to the people behind <MdxLink href="https://react.dev">React</MdxLink>, <MdxLink href="https://base-ui.com">Base UI</MdxLink>, <MdxLink href="https://tanstack.com">TanStack</MdxLink>, and <MdxLink href="https://lucide.dev">Lucide</MdxLink>, and to the wider open-source community. Their craft makes ours possible.</p></CharacterLegend></Section>
    <Section id="assets" title="Ready for the next thing."><p>Logos, icons, static and animated Spirits, and generated social images share the same artwork. Marketing keeps Gosh at ease.</p><Button asChild variant="solid" trailingIcon={<ArrowRight />}><a href="/brand/assets">Explore and download the assets</a></Button></Section>
  </BrandLayout>;
}

export function BrandCharacters() {
  const [variant,setVariant] = useState<CharacterVariant>('filled');
  const [character,setCharacter] = useState<Character>('gosh');
  return <BrandLayout path="/brand/characters" items={characterToc} intro={<div className="brand-hero"><div><span className="brand-eyebrow">Gosh and friends</span><DocHeading as="h1" id="overview">The Ghost UI Spirits</DocHeading><p>Gosh is the host Spirit. Lumi offers ideas, Ember encourages the next step, Jack gives thanks, and Hex points out useful details.</p></div><GoshHello /></div>}>
    <Section id="characters" title="The five Spirits."><div className="brand-variant-controls"><Tabs.Root variant="segmented" value={variant} onValueChange={value => setVariant(value as CharacterVariant)}><Tabs.List aria-label="Spirit appearance"><Tabs.Tab value="filled">Pastel fill</Tabs.Tab><Tabs.Tab value="outline">Outline</Tabs.Tab></Tabs.List></Tabs.Root></div><Cast variant={variant} /><p>A soft blue for Gosh, butter for Lumi, rose for Ember, apricot for Jack, and lilac for Hex. Light pastel fills keep the same family of colors with enough contrast for the eyes.</p></Section>
    <Section id="emotions" title="Small changes. Clear feelings."><p>The same face supports three useful moments. Seven additional expressions remain parked for future use cases.</p><Tabs.Root variant="segmented" value={character} onValueChange={value => setCharacter(value as Character)}><Tabs.List aria-label="Choose a Spirit">{characterNames.map(id => <Tabs.Tab key={id} value={id}>{characters[id].name}</Tabs.Tab>)}</Tabs.List></Tabs.Root><div className="brand-expression-grid">{(Object.keys(emotionUsage) as MascotPurpose[]).map(purpose => {const usage = emotionUsage[purpose]; return <div className="brand-expression" key={purpose}><MascotMedia purpose={purpose} character={character} size={116} variant={variant} /><span>{usage.label}</span><p>{usage.purpose}</p></div>})}</div><Collapsible.Root variant="plain" className="brand-parked-emotions"><h3><Collapsible.Trigger className="ui-disclosure" indicator={<Collapsible.Indicator />}>Parked expressions</Collapsible.Trigger></h3><p>Additional expressions for extensions and future use cases. Preview them here; they are not used in current product flows.</p><Collapsible.Panel><div className="brand-expression-grid">{parkedEmotions.map(key => {const emotion = emotions.find(item => item.key === key)!; return <div className="brand-expression" key={key}><Mascot character={character} size={116} emotion={key} variant={variant} /><span>{emotion.name}</span><p>{emotion.use}</p></div>})}</div></Collapsible.Panel></Collapsible.Root></Section>
    <Section id="motion" title="A gesture of their own."><p>One small gesture at a time.</p><div className="brand-gesture-grid">{gestures.map(item => <GestureCard key={item.character} {...item} />)}</div></Section>
    <Section id="night" title="A little light after dark."><div className="brand-night-preview"><MascotMotion size={340} variant="filled" night /><div><h3>Gosh brought a flashlight</h3><p>A warm spill and a closer flashlight sit beside Gosh’s resting face. The logo uses this flashlight portrait in dark mode and the pastel mark in light mode.</p><DownloadButton href="/brand/downloads/gosh-flashlight.svg">Download the flashlight SVG</DownloadButton></div></div></Section>
  </BrandLayout>;
}

export function BrandAssets() {
  return <BrandLayout path="/brand/assets" items={assetToc} intro={<div className="brand-hero"><div><span className="brand-eyebrow">Brand assets</span><DocHeading as="h1" id="overview">Ready to<br />make yours</DocHeading><p>Download the Ghost UI logo, Spirits, and social artwork.</p></div><Mascot character="hex" size={190} variant="filled" /></div>}>
    <Section id="downloads" title="Take a copy."><DownloadTable label="Brand downloads" rows={[
      ['The complete brand pack','SVG · PNG · Lottie JSON · animated SVG · usage guide','/brand/ghost-ui-brand.zip'],
      ['Full logo','Pastel mark and logotype · SVG','/brand/downloads/ghost-ui-logo.svg'],
      ['Logotype','Outlined lettering · SVG','/brand/downloads/ghost-ui-logotype.svg'],
      ['Pastel logomark','Primary SVG · transparent ground','/brand/downloads/gosh-filled.svg'],
      ['Outline logomark','Alternate SVG · transparent ground','/brand/downloads/gosh-outline.svg'],
      ['Favicon and app icons','SVG · ICO · PNG · included in the complete pack','/favicon.svg'],
    ].map(([name,description,url]) => ({name,description,actions:<DownloadButton href={url} variant="subtle">Download</DownloadButton>}))} /></Section>
    <Section id="character-assets" title="Spirit downloads."><Cast variant="filled" /><DownloadTable label="Spirit downloads" rows={characterNames.map(id => ({name:characters[id].name,description:characters[id].role,actions:<CharacterDownloads character={id} />}))} /><p>Lottie files are self-contained vectors at 60fps. The complete pack includes outline, pastel, light, dark and Gosh’s nightlight. Animated SVGs use a quiet idle loop with a reduced-motion fallback. Your app owns downloaded JSON playback and accessibility policy.</p></Section>
    <Section id="social" title="A quiet first impression."><p>Every public page gets a generated 1200 × 630 PNG. Page titles and descriptions stay readable beside a calm component specimen and the pastel mark.</p><div className="brand-asset-grid">{[
      ['Ghost UI · light',ogAssetPath('/')],['Ghost UI · dark',ogAssetPath('/','dark')],['Button',ogAssetPath('/components/button')],['Calendar',ogAssetPath('/components/calendar')],
    ].map(([name,url]) => <AssetCard key={url} name={name} image={url} alt={`${name} social image with the pastel Ghost UI mark and a page-specific preview`} downloads={<DownloadButton href={url} variant="outline">Download PNG</DownloadButton>} />)}</div></Section>
    <Section id="repository" title="A little company in the repository."><p>A calm family portrait for the README, release notes, and contributor pages.</p><AssetCard name="Repository family" image="/brand/downloads/repository-family.png" alt="The Ghost UI logo above Gosh, Lumi, Ember, Jack and Hex, all at ease in pastel colors" downloads={<div className="brand-asset-downloads"><DownloadButton href="/brand/downloads/repository-family.svg" variant="outline">Download SVG</DownloadButton><DownloadButton href="/brand/downloads/repository-family.png" variant="outline">Download PNG</DownloadButton></div>} /></Section>
    <Section id="usage" title="Keep it considered."><p>Keep static logo expressions at ease, proportions intact, and space around the artwork. Use the outline on a clear ground, or the supplied pastel fill. Keep useful instructions, credits and important claims as real text outside an image.</p><DownloadButton href="/brand/downloads/brand-guide.md">Download the usage guide</DownloadButton></Section>
  </BrandLayout>;
}
