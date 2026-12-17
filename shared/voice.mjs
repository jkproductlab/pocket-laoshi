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
export function createVoiceTutor({synth,Utterance,onStatus=()=>{},waitMs=2500,schedule=setTimeout,unschedule=clearTimeout}={}){
 let generation=0,active=null,pending=null,timer=null,poll=null;
 const supported=!!(synth&&typeof synth.getVoices==='function'&&typeof synth.speak==='function'&&typeof synth.cancel==='function'&&typeof Utterance==='function');
 function voices(){try{return synth.getVoices()}catch{return []}}
 function clearPending(){pending=null;if(timer!==null)unschedule(timer);if(poll!==null)unschedule(poll);timer=poll=null}
 function stop(){generation++;clearPending();active=null;if(supported){try{synth.cancel()}catch{}}onStatus('idle')}
 function play(text,voice,token){if(token!==generation)return false;clearPending();try{const u=new Utterance(text.slice(0,4000));u.voice=voice;u.lang=voice.lang;u.rate=.9;active=u;
 u.onend=()=>{if(token===generation){active=null;onStatus('idle')}};
 u.onerror=()=>{if(token===generation){active=null;onStatus('error')}};
 onStatus('speaking');synth.speak(u);return true}catch{active=null;onStatus('error');return false}}
 function tryPending(){if(!pending)return false;const p=pending,v=chooseVoice(voices(),p.lang);return v?play(p.text,v,p.token):false}
 function pollPending(){poll=null;if(pending&&!tryPending()&&pending)poll=schedule(pollPending,150)}
 if(supported){voices();synth.addEventListener?.('voiceschanged',tryPending)}
 function speak(value,lang,permission,kind){
  stop();if(!permittedSpeech(permission,kind))return false;
  if(!supported){onStatus('unsupported');return false}
  const text=speechText(value,lang);if(!text){onStatus('no-content');return false}
  const voice=chooseVoice(voices(),lang);if(voice)return play(text,voice,generation);
  const token=generation;pending={text,lang,token};onStatus('preparing');
  timer=schedule(()=>{if(token!==generation||!pending)return;if(tryPending())return;clearPending();onStatus('no-voice')},waitMs);
  poll=schedule(pollPending,150);return true;
 }
 return {supported,speak,stop};
}
