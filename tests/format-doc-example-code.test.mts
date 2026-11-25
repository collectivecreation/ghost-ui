import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDocExampleCode } from '../scripts/format-doc-example-code.mts';
import { transform } from 'esbuild';
import ts from 'typescript';

test('portable JSX shows ordinary intervals and drops only bundler marker comments', async () => {
  const input = '// apps/web/src/demos/ui/postcard.tsx\nconst Demo = () => <Root autoplayInterval={8e3} />;\n// <stdin>\nexport default Demo;';
  const output = await formatDocExampleCode(input);
  assert.match(output, /autoplayInterval=\{8000\}/);
  assert.doesNotMatch(output, /<stdin>|apps\/web/);
  assert.equal(await formatDocExampleCode(output), output);
});

test('text, licenses and significant numeric syntax remain intact', async () => {
  const input = '/*! License */\nconst a = "// <stdin> 8e3";\nconst b = `\n// <stdin>\n8e3`;\nconst c = <p>// &lt;stdin&gt; 8e3</p>;\nconst d = [1e-7, 1e20, 0x10, 0n, -0, -2e3];\n';
  const output = await formatDocExampleCode(input);
  const compile = async (text: string) => (await transform(text, { loader: 'jsx', minify: true, legalComments: 'none' })).code;
  assert.equal(await compile(output), await compile(input));
  assert.match(output, /\/\*! License \*\//);
  assert.equal(await formatDocExampleCode(output), output);
});

test('expanded scientific numbers remain valid property-access expressions', async () => {
  assert.equal(await formatDocExampleCode('const label = 1e6.toLocaleString();'), 'const label = (1000000).toLocaleString();\n');
});

test('the selected default composition precedes supporting data and helpers', async () => {
  const source='import { Root } from "owner";\nconst data = [1];\nfunction Helper(){return data;}\nfunction Example(){return <Root selected="compact"/>;}\nexport { Example as default };';
  const output=await formatDocExampleCode(source);
  assert.ok(output.indexOf('export default function Example') < output.indexOf('const data'));
  assert.match(output, /selected="compact"/);
  assert.equal(await formatDocExampleCode(output), output);
});

test('readable JSX keeps directives, import execution order and comments', async () => {
  const source = '"use client";\n/*! License */\nimport "./tokens.css";\nimport { Button } from "owner";\n// Host overrides must follow defaults.\nimport "./overrides.css";\nfunction Example(){return <section aria-label="Actions"><Button disabled={false} onClick={() => console.log("saved")}>Save changes</Button></section>;}\nexport {Example as default};';
  const output = await formatDocExampleCode(source);
  const tree = ts.createSourceFile('example.jsx', output, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  assert.equal(((tree.statements[0] as ts.ExpressionStatement).expression as ts.StringLiteral).text, 'use client');
  assert.deepEqual(tree.statements.filter(ts.isImportDeclaration).map(node => (node.moduleSpecifier as ts.StringLiteral).text), ['./tokens.css', 'owner', './overrides.css']);
  assert.match(output, /License/);
  assert.match(output, /Host overrides must follow defaults/);
  assert.doesNotMatch(output, /import[^\n]+\n\nimport/);
  assert.match(output, /import "\.\/overrides.css";\n\nexport default/);
  assert.match(output, /<section[^>]+>\n\s+<Button/);
  assert.equal(await formatDocExampleCode(output), output);
});

test('JSX whitespace and multiline expressions retain their compiled behavior', async () => {
  const source = 'import {Button} from "owner";\nfunction Example(){return <p>Before <Button aria-label="A very long accessible name that must remain complete" data-detail="Another long property that should wrap across lines"> inside </Button> after{`line one\\nline two`}<span>{" "}</span></p>;}\nexport {Example as default};';
  const output = await formatDocExampleCode(source);
  const compile = async (text: string) => (await transform(text, { loader: 'jsx', minify: true, format: 'esm' })).code;
  assert.equal(await compile(output), await compile(source));
  assert.equal(await formatDocExampleCode(output), output);
});

test('explicit spaces around adjacent JSX text remain separate React children', async () => {
  const source = 'function Example(){return <output>{count} cells · sum {sum}{" "}\n · average{" "}{average}</output>;}\nexport {Example as default};';
  const output = await formatDocExampleCode(source);
  const compile = async (text: string) => (await transform(text, { loader: 'jsx', minify: true, format: 'esm' })).code;
  assert.equal(await compile(output), await compile(source));
  assert.equal(await formatDocExampleCode(output), output);
});
