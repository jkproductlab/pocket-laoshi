// Explicitly requested, device-local speech only. No network fallback or microphone.
const locale=s=>String(s||'').replace(/_/g,'-').toLowerCase();
export function chooseVoice(voices,lang){
 const target=locale(lang),base=target.split('-')[0];if(!base)return null;
 const local=Array.from(voices||[]).filter(v=>v.localService===true&&locale(v.lang).split('-')[0]===base);
 return local.find(v=>locale(v.lang)===target)||local.find(v=>v.default)||local[0]||null;
}
export function speechText(value,lang){
 if(typeof value==='string')return value.trim();
 if(Array.isArray(value))return value.map(v=>speechText(v,lang)).filter(Boolean).join('. ');
 if(value&&typeof value==='object'){const base=locale(lang).split('-')[0];return typeof value[base]==='string'?value[base].trim():''}
 return '';
}
export function permittedSpeech({practice,marked,hintVisible},kind){
 return practice===true&&(kind==='question'||(kind==='hint'&&!marked&&hintVisible===true)||(kind==='solution'&&marked===true));
}
export function createVoiceTutor({synth,Utterance,onStatus=()=>{}}={}){
 let generation=0,active=null;
 const supported=!!(synth&&typeof synth.getVoices==='function'&&typeof synth.speak==='function'&&typeof synth.cancel==='function'&&typeof Utterance==='function');
 function stop(){generation++;active=null;if(supported){try{synth.cancel()}catch{}}onStatus('idle')}
 function speak(value,lang,permission,kind){
  stop();if(!permittedSpeech(permission,kind))return false;
  if(!supported){onStatus('unsupported');return false}
  const text=speechText(value,lang);if(!text){onStatus('no-content');return false}
  try{
   const voice=chooseVoice(synth.getVoices(),lang);if(!voice){onStatus('no-voice');return false}
   const token=generation,u=new Utterance(text.slice(0,4000));u.voice=voice;u.lang=voice.lang;u.rate=.9;active=u;
   u.onend=()=>{if(token===generation){active=null;onStatus('idle')}};
   u.onerror=()=>{if(token===generation){active=null;onStatus('error')}};
   onStatus('speaking');synth.speak(u);return true;
  }catch{active=null;onStatus('error');return false}
 }
 return {supported,speak,stop};
}
