import test from 'node:test';
import assert from 'node:assert/strict';
import {mathTokens,renderMath} from '../shared/math-typography.mjs';
test('stacked fractions preserve grouping and mixed numbers',()=>{
  const input='Calculate (7/9) ÷ (1/9). 2 1/3';
  const tokens=mathTokens(input);
  assert.deepEqual(tokens.filter(t=>t.kind==='fraction').map(t=>t.raw),['7/9','1/9','1/3']);
  assert.equal(tokens.map(t=>t.raw).join(''),input);
});
test('dates, decimal slash, zero denominator, spaced score remain unchanged',()=>{
  for(const s of ['17/12/2026','1.5/2','3/0','3 / 5','https://a/1/2/3'])assert.ok(mathTokens(s).every(t=>t.kind==='text'),s);
});
test('powers and roots',()=>assert.deepEqual(mathTokens('5^2 + sqrt(64) + 25 cm2').filter(t=>t.kind!=='text').map(t=>t.kind),['power','root','power']));
test('bilingual input and literal markup survive tokenisation',()=>{
  const s='คำนวณ 2/5\nCalculate 2/5 <script>';
  assert.equal(mathTokens(s).map(t=>t.raw).join(''),s);
});
test('DOM renderer keeps source text, no HTML interpolation',()=>{
  class Node {constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={};this.dataset={};this.raw=''}set textContent(v){this.raw=String(v);this.children=[]}get textContent(){return this.raw+this.children.map(x=>x.textContent).join('')}append(...c){this.children.push(...c)}replaceChildren(...c){this.raw='';this.children=c}setAttribute(){}}
  const doc={createElement:t=>new Node(t,doc),createTextNode:t=>{const n=new Node('#text',doc);n.textContent=t;return n},createDocumentFragment:()=>new Node('#fragment',doc),getElementById:()=>null};doc.head=new Node('head',doc);
  const host=new Node('div',doc);const s='Hint: (7/9) <script> 5^2';
  renderMath(host,s);assert.equal(host.textContent,s);assert.equal(doc.head.children.length,1);
});

test('sentence-ending fractions including pi render as fractions, decimals and multi-slash dates stay literal',()=>{for(const s of ['Use π = 22/7.','Find 3/4.','ใช้ π = 22/7.']){const t=mathTokens(s);assert.equal(t.filter(x=>x.kind==='fraction').length,1);assert.equal(t.map(x=>x.raw).join(''),s)}for(const s of ['22/7.5','17/12/2026.','1.5/2.'])assert.ok(mathTokens(s).every(x=>x.kind==='text'))});
