/* Local text extraction for text-based PDFs. No upload, no service call. */
const VENDOR = new URL('./vendor/pdfjs/', import.meta.url);
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_PAGES = 100;
const MAX_ITEMS = 100000;
const MAX_DOCUMENT_CHARS = 2_000_000;
const MAX_PAGE_CHARS = 250_000;

// PDF.js reads font resources via fs on Node and via fetch in a browser.
function assetPath(name){const url=new URL(name,VENDOR);if(url.protocol==='file:'&&typeof process==='object'&&process.versions?.node){const path=decodeURIComponent(url.pathname);return process.platform==='win32'?path.replace(/^\/(?=[A-Za-z]:)/,''):path;}return url.href;}

function median(values) {
  const sorted = values.slice().sort((a,b)=>a-b);
  return sorted[Math.floor(sorted.length/2)] || 1;
}

// Convert PDF.js text fragments into stable fixed-column lines. The coordinate
// layout keeps journal header/footer alignment and multiple payroll columns.
export function layoutTextItems(items) {
  if(items.length>MAX_ITEMS)throw new Error('Das PDF enthält zu viele Textbestandteile.');
  const fragments = items.filter(item => typeof item.str === 'string' && item.str.trim() && Array.isArray(item.transform) && item.transform.length===6 && Number.isFinite(item.transform[4]) && Number.isFinite(item.transform[5])).map((item,seq) => ({
    text:item.str.replace(/[\u00a0\u202f]/g,' ').replace(/[\r\n]/g,' '), x:item.transform[4],y:item.transform[5], w: Math.abs(item.width)||0, h: Math.abs(item.height)||Math.hypot(item.transform[2],item.transform[3])||8,seq
  }));
  if (!fragments.length) return '';
  if (fragments.length > MAX_ITEMS) throw new Error('Das PDF enthält zu viele Textbestandteile.');
  // Use median character width so fixed-position labels and numeric columns
  // align even when an occasional header has a larger proportional font.
  const widths=fragments.filter(v=>v.text.length>=2&&v.w>0).map(v=>v.w/v.text.length).filter(w=>w>=1&&w<=30);
  const cw=Math.max(2,Math.min(14,median(widths||[])));
  const baselineTol=Math.max(0.65,Math.min(2.4,median(fragments.map(v=>v.h))*.22));
  const left=fragments.reduce((min,v)=>Math.min(min,v.x),Infinity);
  fragments.sort((a,b)=>b.y-a.y||a.x-b.x||a.seq-b.seq);
  const rows=[];
  for(const item of fragments){
    let last=rows.at(-1);
    if(!last||Math.abs(last.y-item.y)>baselineTol){last={y:item.y,items:[]};rows.push(last);}
    last.items.push(item);
  }
  let pageChars=0;
  return rows.map(({items})=>{
    items.sort((a,b)=>a.x-b.x||a.seq-b.seq);
    let result='',prev;
    for (const item of items) {
      const target = Math.max(0,Math.min(1000,Math.round((item.x-left)/cw)));
      if(!prev){result+=' '.repeat(target)+item.text;prev=item;continue;}
      const gap=item.x-(prev.x+prev.w);
      // A new visual column has at least two spaces; neighbouring fragments
      // can be split inside a word and must not be separated gratuitously.
      let pad=Math.max(0,target-result.length);
      if(gap>cw*1.25) pad=Math.max(2,pad);
      else if(gap>cw*.22 && !/\s$/.test(result) && !/^\s/.test(item.text))pad=Math.max(1,pad);
      else if(gap<=cw*.22)pad=0;
      if(pad)result+=' '.repeat(pad);
      result+=item.text;prev=item;
    }
    result=result.trimEnd();
    pageChars+=result.length+1;
    if(pageChars>MAX_PAGE_CHARS)throw new Error('Die PDF-Seite enthält zu viel Text.');
    return result;
  }).join('\n');
}

export async function extractPdf(file,password='',options={}){
  const length=file?.size??file?.byteLength;
  if(length>MAX_BYTES)throw new Error('Das PDF überschreitet 20 MB.');
  const bytes = file instanceof Uint8Array ? new Uint8Array(file) : file instanceof ArrayBuffer ? new Uint8Array(file.slice(0)) : file?.arrayBuffer ? new Uint8Array(await file.arrayBuffer()) : null;
  if(!bytes||!bytes.length)throw new Error('Keine gültige PDF-Datei ausgewählt.');
  if(bytes.length>MAX_BYTES)throw new Error('Das PDF überschreitet 20 MB.');
  if(!(new TextDecoder('ascii').decode(bytes.subarray(0,1024)).includes('%PDF-')))throw new Error('Keine gültige PDF-Datei.');
  // options supplies a dependency in Node-based regression tests only. Browser
  // paths resolve to the locally distributed PDF.js assets on the same origin.
  const pdfjs=options.pdfjs??await import(new URL('pdf.mjs',VENDOR).href);
  if(!options.pdfjs)pdfjs.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.mjs',VENDOR).href;
  // Some owner-encrypted journals allow only an empty opening password.
  // Always try without credentials first, and retry only a password failure.
  // Each loading task owns a copy because a real worker can transfer its buffer.
  const open=pass=>pdfjs.getDocument({data:bytes.slice(),password:pass,isEvalSupported:false,useSystemFonts:false,disableFontFace:true,useWasm:false,useWorkerFetch:false,stopAtErrors:true,cMapPacked:true,...(options.resources||{cMapUrl:assetPath('cmaps/'),standardFontDataUrl:assetPath('standard_fonts/')})});
  let task=open('');
  try {
    let pdf;
    try{pdf=await task.promise;}catch(error){
      if(error.name!=='PasswordException'||!password)throw error;
      await task.destroy().catch(()=>{});
      task=open(String(password));
      pdf=await task.promise;
    }
    if(pdf.numPages>MAX_PAGES)throw new Error('Das PDF enthält mehr als 100 Seiten.');
    const pages=[]; let totalItems=0,totalChars=0;
    for(let n=1;n<=pdf.numPages;n++){
      const page=await pdf.getPage(n);
      const content=await page.getTextContent({includeMarkedContent:false});
      totalItems+=content.items.length;
      if(totalItems>MAX_ITEMS)throw new Error('Das PDF enthält zu viele Textbestandteile.');
      const pageText=layoutTextItems(content.items);
      totalChars+=pageText.length;
      if(totalChars>MAX_DOCUMENT_CHARS)throw new Error('Das PDF enthält zu viel Text.');
      pages.push(pageText);
      page.cleanup();
    }
    if(!pages.some(x=>x.trim()))throw new Error('Kein lesbarer PDF-Text gefunden (Bild/PDF-Scan ohne Textschicht wird noch nicht unterstützt).');
    return pages;
  }finally{await task.destroy().catch(()=>{});}
}
