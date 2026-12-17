// Presentation only: preserve original textContent for speech, copy and accessibility.
export function mathTokens(value) {
  const text=String(value??'');
  const pattern=/\d+(?:\/\d+){2,}|\d+(?:\.\d+)?\/\d+(?:\.\d+)?|\b(?:sqrt)\(\d+(?:\.\d+)?\)|(?:\d+|(?:cm|mm|km|m))\^[23]|\b(?:cm|mm|km|m)[23]\b/g;
  const out=[];let at=0;
  for(const m of text.matchAll(pattern)){
    const raw=m[0],start=m.index,end=start+raw.length;
    if(start>at)out.push({kind:'text',raw:text.slice(at,start)});
    let kind='text';
    if(/^\d+\/[1-9]\d*$/.test(raw)&&!/[\d./]/.test(text[start-1]??'')&&!/[\d/]/.test(text[end]??'')&&!(text[end]==='.'&&/\d/.test(text[end+1]??'')))kind='fraction';
    else if(/^sqrt\(/.test(raw))kind='root';
    else if(/\^[23]$/.test(raw)||/^(?:cm|mm|km|m)[23]$/.test(raw))kind='power';
    out.push({kind,raw});at=end;
  }
  if(at<text.length)out.push({kind:'text',raw:text.slice(at)});
  return out;
}
export function renderMath(host,value){
  const doc=host.ownerDocument;
  const fragment=doc.createDocumentFragment();
  const span=(text,css)=>{const e=doc.createElement('span');e.textContent=text;e.style.cssText=css;return e};
  for(const {kind,raw} of mathTokens(value)){
    if(kind==='text'){fragment.append(doc.createTextNode(raw));continue}
    const visual=doc.createElement('span');visual.setAttribute('aria-hidden','true');
    const original=span(raw,'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;');
    // Keep accessible source text only once; visual glyphs use CSS generated content.
    const wrap=doc.createElement('span');wrap.style.cssText='display:inline-block;white-space:nowrap;vertical-align:middle;position:relative;max-width:100%;';
    // Visual nodes are empty text nodes with CSS generated content via attr().
    const glyph=(v,css)=>{const e=doc.createElement('span');e.className='pl-math-glyph';e.dataset.glyph=v;e.style.cssText=css;return e};
    if(kind==='fraction'){
      const [n,d]=raw.split('/');
      visual.style.cssText='display:inline-flex;flex-direction:column;align-items:stretch;text-align:center;line-height:1.15;font-size:.88em;vertical-align:middle;min-width:.8em;margin:0 .08em;';
      visual.append(glyph(n,'display:block;border-bottom:1px solid currentColor;padding:0 .13em .06em;'),glyph(d,'display:block;padding:.06em .13em 0;'));
    }else if(kind==='root'){
      visual.append(glyph('√',''),glyph(raw.slice(5,-1),'border-top:1px solid currentColor;'));
    }else{
      const base=raw.slice(0,-1).replace(/\^$/,'');
      visual.append(glyph(base,''),glyph(raw.slice(-1),'font-size:.7em;vertical-align:super;'));
    }
    wrap.append(original,visual);fragment.append(wrap);
  }
  if(!doc.getElementById('pl-math-style')){
    const style=doc.createElement('style');style.id='pl-math-style';style.textContent='.pl-math-glyph::before{content:attr(data-glyph)}';doc.head.append(style);
  }
  host.replaceChildren(fragment);
}
