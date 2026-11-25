import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { focusDocExampleCode, focusDocExampleCss } from '../scripts/focus-doc-example-code.mts';

function bundle(code: string): string {
  return buildSync({ stdin: { contents: code, loader: 'jsx' }, bundle: true, write: false, format: 'cjs', jsxFactory: 'h', logLevel: 'silent' }).outputFiles[0].text;
}
function render(code: string): unknown {
  const module: { exports: { default?: () => unknown } } = { exports: {} };
  const h = (type: string | ((props: Record<string, unknown>) => unknown), props: Record<string, unknown> | null, ...children: unknown[]): unknown => typeof type === 'function' ? type({ ...props, ...(children.length ? { children } : {}) }) : { type, props, children };
  new Function('module', 'h', bundle(code))(module, h);
  return module.exports.default!();
}
const recipe = (body: string) => `${body}\nexport { Example as default };`;

test('selects a dispatcher entry and removes other configurations without losing helpers', () => {
  const source = recipe(`
    const data = ['Saved'];
    function Small(){ return <button>{data[0]}</button>; }
    function Large(){ return <aside>Unrelated</aside>; }
    const EXAMPLES = { small: Small, large: Large };
    function Demo({example='large'}) { const Selected = EXAMPLES[example]; return <Selected />; }
    function Example(){ return <Demo example="small" />; }
  `);
  const focused = bundle(focusDocExampleCode(source));
  assert.doesNotMatch(focused, /Unrelated|EXAMPLES|function Demo/);
  assert.match(focused, /Saved/);
  assert.deepEqual(render(source), render(focusDocExampleCode(source)));
});

test('fixed props, aliases, defaults, booleans and branches become the shown composition', () => {
  const source = recipe(`
    function Demo({variant: mode='single', disabled=false, count=2}) {
      const multiple=mode==='multiple';
      if(mode==='unavailable') return <p>Unrelated error</p>;
      return <section data-count={count} aria-disabled={disabled}>{multiple ? <p>Many</p> : <p>One</p>}</section>;
    }
    function Example(){ return <Demo variant="multiple" disabled count={0} />; }
  `);
  const focused = bundle(focusDocExampleCode(source));
  assert.doesNotMatch(focused, /Unrelated error|"One"|variant|mode ===/);
  assert.deepEqual(render(source), render(focusDocExampleCode(source)));
  assert.equal(focusDocExampleCode(focusDocExampleCode(source)), focusDocExampleCode(source));
});

test('a fixed early return removes the unused fallback but runtime exits keep it', () => {
  const source = recipe(`
    function Fallback(){return <p>Other layout</p>;}
    function Demo({compact}) {
      if (compact) {
        const label = 'Compact';
        return <p>{label}</p>;
      }
      return <Fallback/>;
    }
    function Example(){return <Demo compact/>;}
  `);
  const focused = focusDocExampleCode(source);
  assert.doesNotMatch(focused, /Fallback|Other layout/);
  assert.deepEqual(render(source), render(focused));
  assert.match(focusDocExampleCode(source.replace('<Demo compact/>', '<Demo compact={read()} />')), /Fallback/);
});

test('unknown props, spreads, children and ref/key retain their component boundary', () => {
  for (const invocation of ['<Demo value={read()} />', '<Demo {...props} />', '<Demo>Content</Demo>', '<Demo key="stable" />', '<Demo ref={ref} />']) {
    const source = recipe(`function Demo(props){return <p>{props.value}</p>;} function Example(){return ${invocation};}`);
    assert.match(focusDocExampleCode(source), /function Demo/);
  }
});

test('runtime state, mutable bindings and shadowed identifiers are preserved', () => {
  const source = recipe(`
    let active='one'; active=read();
    function Demo({variant='multiple'}) {
      const [value,setValue]=useState(false);
      const label = (variant) => variant;
      return <button onClick={()=>setValue(!value)}>{value ? active : label('idle')}</button>;
    }
    function Example(){return <Demo />;}
  `);
  const focused = focusDocExampleCode(source);
  assert.match(focused, /useState\(false\)/);
  assert.match(focused, /setValue\(!value\)/);
  assert.match(focused, /variant => variant/);
  assert.match(focused, /value \? active/);
});

test('side effects and shared component usages are not specialized away', () => {
  const source = recipe(`
    const options={a: report(), b:'ready'};
    function Demo({value='default'}){return <p>{options.b}{value}</p>;}
    function Example(){return <><Demo value="one"/><Demo value="two"/></>;}
  `);
  const focused = bundle(focusDocExampleCode(source));
  assert.match(focused, /report\(\)/);
  assert.match(focused, /function Demo/);
  assert.match(focused, /"one"/); assert.match(focused, /"two"/);
});

test('object props retain accessibility names, zero, false and undefined defaults', () => {
  const source = recipe(`function Demo(props){return <input {...props}/>;} function Example(){return <Demo aria-label="Signature" disabled={false} tabIndex={0}/>;}`);
  assert.deepEqual(render(source), render(focusDocExampleCode(source)));
});

test('mutable or escaped registries, method receivers and arguments keep runtime semantics', () => {
  for (const change of ['options.a="changed";', 'mutate(options);']) {
    const source = recipe(`const options={a:'initial'}; function mutate(value){value.a='changed';} ${change} function Demo(){return <p>{options.a}</p>;} function Example(){return <Demo/>;}`);
    assert.deepEqual(render(source), render(focusDocExampleCode(source)));
  }
  const method = recipe(`const options={a:'initial', read(){return this.a;}}; function Example(){return <p>{options.read()}</p>;}`);
  assert.deepEqual(render(method), render(focusDocExampleCode(method)));
  const args = recipe(`function Demo(){return <p>{arguments[0].value}</p>;} function Example(){return <Demo value="kept"/>;}`);
  assert.deepEqual(render(args), render(focusDocExampleCode(args)));
});

test('CSS keeps reachable selectors, dynamic classes and responsive/state dependencies in order', () => {
  const css = `.unused {color:red} .used, .unused {color:blue}
    @media (width < 600px) { .used:hover {color:green} .unrelated {color:pink} }
    .used:not(.missing) {padding:8px} :is(.used,.other) {margin:0}
    .used .missing {display:none} .ui-popup.ui-select-popup {max-width:100%}
    .size-sm {gap:2px} .size-lg {gap:8px}
    @keyframes pulse {from{opacity:0}to{opacity:1}}`;
  const code = 'const view=<div className={`used size-${size}`} />;';
  const focused = focusDocExampleCss(css, code);
  assert.doesNotMatch(focused, /\.unused|\.unrelated|\.used \.missing/);
  assert.match(focused, /\.used:not\(\.missing\)/);
  assert.match(focused, /:is\(\.used,\.other\)/);
  assert.match(focused, /@media[\s\S]*\.used:hover/);
  assert.match(focused, /\.size-sm[\s\S]*\.size-lg/);
  assert.match(focused, /@keyframes pulse/);
  assert.match(focused, /\.ui-popup/);
  assert.ok(focused.indexOf('color:blue') < focused.indexOf('color:green'));
});

test('CSS with no applicable rules is empty, not a common stylesheet fallback', () => {
  assert.equal(focusDocExampleCss(undefined, '<p />'), '');
  assert.equal(focusDocExampleCss('/* note */ @media (width < 600px){.other{color:red}}', '<p />'), '');
  assert.match(focusDocExampleCss('.item-small {gap:4px}', 'const cls="item-"+size'), /item-small/);
  assert.throws(() => focusDocExampleCss('.broken {', ''), /Unclosed/);
  assert.match(focusDocExampleCss('.dark .item {color:white} .foo\\:bar {color:red}', '<p className="item foo:bar"/>'), /foo\\:bar/);
});

test('unused external icon libraries are removed only when their packages declare no side effects', () => {
  const source = recipe(`
    import { BrainIcon } from '@phosphor-icons/react/dist/csr/Brain';
    import { IconRobot } from '@tabler/icons-react';
    import { RiRobot2Line } from '@remixicon/react';
    import { HugeiconsIcon } from '@hugeicons/react';
    import { unused } from 'unknown-initialization-package';
    import './register.css';
    function Example(){return <p>Only this example</p>;}
  `);
  const result = focusDocExampleCode(source);
  assert.doesNotMatch(result, /phosphor|tabler|remixicon|hugeicons/);
  assert.match(result, /import ['"]unknown-initialization-package['"]/);
  assert.match(result, /import ['"]\.\/register.css['"]/);
  assert.doesNotMatch(result, /\bunused\b/);
});

test('selected provider imports remain while sibling libraries and unused JSX data disappear', () => {
  const source = recipe(`
    import { BrainIcon } from '@phosphor-icons/react/dist/csr/Brain';
    import { IconRobot } from '@tabler/icons-react';
    const unrelated = {icon: <IconRobot aria-label="Unrelated"/>};
    function Example(){return <BrainIcon weight="light"/>;}
  `);
  const result = focusDocExampleCode(source);
  assert.match(result, /BrainIcon|weight="light"/);
  assert.doesNotMatch(result, /tabler|IconRobot|unrelated|Unrelated/);
});

test('discarding unused React element data does not execute components or retain its helper graph', () => {
  const source = recipe(`
    function Unused(){return <aside>Other configuration</aside>;}
    const labels = [{icon:<Unused/>}];
    function Example(){return <p>Selected</p>;}
  `);
  const result = focusDocExampleCode(source);
  assert.doesNotMatch(result, /Unused|labels|Other configuration/);
  assert.match(result, /Selected/);
});

test('element prop/child effects, spreads and member lookups survive pruning', () => {
  for (const expression of ['<p>{record()}</p>', '<p title={record()}/>', '<p {...props}/>','<registry.Component/>']) {
    const source = recipe(`
      const calls=[];function record(){calls.push('called');return 'value';}
      const props={get title(){calls.push('spread');return 'value';}};
      const registry={get Component(){calls.push('lookup');return 'span';}};
      const unused=${expression};
      function Example(){return <p>{calls.join(',')}</p>;}
    `);
    const result = focusDocExampleCode(source);
    assert.deepEqual(render(result), render(source));
  }
});

test('unused React component factories are allocations, not setup or hook calls', () => {
  const source = recipe(`
    import * as React from 'react';
    import {memo as wrap, useEffect} from 'react';
    function Unused(){return <aside>Other example</aside>;}
    const Other=React.forwardRef(Unused);
    const AlsoUnused=wrap(Unused);
    function Example(){useEffect(record, []);return <p>Selected</p>;}
  `);
  const result = focusDocExampleCode(source);
  assert.doesNotMatch(result, /Unused|Other example|forwardRef|wrap|const Other/);
  assert.match(result, /useEffect\(record, \[\]\)/);
  const effectful = recipe(`import * as React from 'react'; const other=React.memo(record()); function Example(){return <p/>;}`);
  assert.match(focusDocExampleCode(effectful), /record\(\)/);
});

test('fixed nested helper props select only the displayed branch while retaining its component and hook boundary', () => {
  const source = recipe(`
    function Frame({children}){return <section>{children}</section>;}
    function Picker({mode='other',children,...rest}){const [value,setValue]=useState(0);return <button {...rest} onClick={()=>setValue(value+1)}>{mode==='selected'?'Shown':'Unrelated'}{children}</button>;}
    function Example(){return <Frame><Picker mode="selected" aria-label="Choice"><span>Child</span></Picker></Frame>;}
  `);
  const result = focusDocExampleCode(source);
  assert.doesNotMatch(result, /Unrelated/);
  assert.match(result, /function Picker/);
  assert.match(result, /useState\(0\)/);
  assert.match(result, /setValue\(value \+ 1\)/);
  assert.match(result, /children/);
  assert.match(result, /\.\.\.rest/);
});

test('nested helpers with conflicting or runtime props retain both outcomes', () => {
  for(const calls of ['<Picker mode="one"/><Picker mode="two"/>','<Picker mode={read()}/>','<Picker {...props}/>']) {
    const source = recipe(`function Picker({mode}){return <p>{mode==='one'?'First':'Second'}</p>;}function Example(){return <section>${calls}</section>;}`);
    const result = focusDocExampleCode(source);
    assert.match(result,/First/);assert.match(result,/Second/);
  }
});

test('children and render slots that can clone elements retain overridable props', () => {
  for(const expression of ['<Clone><Picker mode="selected"/></Clone>', '<Clone render={<Picker mode="selected"/>}/>']) {
    const source = recipe(`import * as React from 'react';function Clone({children,render}){return React.cloneElement(children??render,{mode:'other'});}function Picker({mode}){return <p>{mode==='selected'?'Shown':'Overridden'}</p>;}function Example(){return ${expression};}`);
    const result = focusDocExampleCode(source);
    assert.match(result,/Overridden/);
    assert.match(result,/mode === ['"]selected['"]/);
  }
});

test('a selected constant function cannot use its nullish fallback, while unknown inputs retain it', () => {
  const source = recipe(`function Frame({children}){return <section>{children}</section>;}function First(){return <p>Selected</p>;}function Other(){return <p>Unrelated</p>;}const examples={first:First,other:Other};function Demo({variant}){const Selected=examples[variant]??Other;return <Frame><Selected/></Frame>;}function Example(){return <Demo variant="first"/>;}`);
  const result = focusDocExampleCode(source);
  assert.doesNotMatch(result, /Unrelated|function Other/);
  assert.deepEqual(render(source), render(result));
  const runtime = recipe(`function Other(){return <p>Fallback</p>;}function Example(){const Selected=read()??Other;return <Selected/>;}`);
  assert.match(focusDocExampleCode(runtime), /read\(\) \?\? Other/);
  const mutable = recipe(`function First(){return <p>First</p>;}function Other(){return <p>Fallback</p>;}First=null;function Example(){const Selected=First??Other;return <Selected/>;}`);
  assert.deepEqual(render(mutable), render(focusDocExampleCode(mutable)));
  assert.match(focusDocExampleCode(mutable), /Fallback/);
});
