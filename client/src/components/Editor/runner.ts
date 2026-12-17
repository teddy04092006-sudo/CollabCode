// iframe sandbox (origin riêng) chứa Web Worker, bị huỷ sau 5 giây
export function runJS(code: string, done: (lines: string[]) => void) {
  const worker = `const out=[];const f=(a)=>a.map(x=>{try{return typeof x==='object'?JSON.stringify(x):String(x)}catch{return String(x)}}).join(' ');
  for(const k of ['log','info','warn','error'])console[k]=(...a)=>{if(out.length<500)out.push((k==='error'?'[error] ':'')+f(a))};
  onmessage=async(e)=>{const t=performance.now();try{await new (Object.getPrototypeOf(async()=>{}).constructor)(e.data)()}catch(x){out.push('[error] '+x)}
  out.push('Xong sau '+(performance.now()-t).toFixed(1)+' ms');postMessage(out)}`;
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.style.display = 'none';
  frame.srcdoc = `<script>const w=new Worker(URL.createObjectURL(new Blob([${JSON.stringify(worker).replace(/</g, '\\u003c')}])));w.onmessage=e=>parent.postMessage(e.data,'*');onmessage=e=>w.postMessage(e.data)</script>`;
  const finish = (lines: string[]) => { clearTimeout(timer); removeEventListener('message', onMsg); frame.remove(); done(lines); };
  const onMsg = (e: MessageEvent) => { if (e.source === frame.contentWindow) finish(e.data); };
  const timer = setTimeout(() => finish(['[error] Quá 5 giây, đã dừng.']), 5000);
  addEventListener('message', onMsg);
  frame.onload = () => frame.contentWindow!.postMessage(code, '*');
  document.body.appendChild(frame);
}
