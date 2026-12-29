/* ShiftVario: local, deterministic parser for the supported World Edition payroll
   and Monatsjournal print layouts. User-entered PDFs only. No network or storage. */
const GER = String.raw`[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}`;
const JNUM = String.raw`[+-]?\d+[.,]\d{2}`;
const MONTHS = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const LABELS = {'200':'Überstunden bezahlt','201':'Überstd. Auszahlg. aus ZA','203':'Mehrarbeit 25% Steuerpfl.','206':'Spätschichtzuschl. 20%','209':'Nachtzuschl.30% 19-20h PF','212':'Nachtzuschl.30% ab 20h','215':'Nachtzuschl.30% Steuerfr.','224':'Sonntagszuschl.50% St.Fr.','230':'Sonntag 150%','233':'Sonntag 150 % St.frei','280':'Pauschale Bereitschaft'};
const PCTS = {'203':25,'206':20,'209':30,'212':30,'215':30,'224':50,'230':150,'233':150,'512':50,'513':50};
const validMonth = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
const num = s => s==null?null:Number(s.replace(/\./g,'').replace(',','.'));
const jnum=s=>s==null?null:Number(s.replace(',','.'));
const round = x=>Math.round((x+Math.sign(x)*Number.EPSILON)*100)/100;
const sum = a=>round(a.reduce((n,x)=>n+x,0));
const eq=(a,b)=>a!=null&&b!=null&&Math.abs(a-b)<0.005;
const lastde = l=>{const ms=l?.match(new RegExp(GER,'g'));return ms?.length?num(ms.at(-1)):null;};
const findval=(lines,prefix)=>lastde(lines.find(l=>l.trimStart().startsWith(prefix)));
const lastplus=l=>l.trimEnd().endsWith('+');
const lastminus=l=>l.trimEnd().endsWith('-');
const compact = line=>line.trim().replace(/\s+/g,' ');
function germanDate(s){if(!s)return null;let [d,m,y]=s.split('.');if(y.length===2)y='20'+y;let date=`${y}-${m}-${d}`;let n=Date.parse(date+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===date?date:null;}
function previous(m){let y=Number(m.slice(0,4)),n=Number(m.slice(5));return n===1?String(y-1).padStart(4,'0')+'-12':m.slice(0,5)+String(n-1).padStart(2,'0');}
const textLines = t=>t.split(/\r?\n/);
function privateKey(text){const match=text.match(/(?:Personal\s*[-.]?\s*(?:Nr\.?|nummer)|Pers\.?\s*[-.]?\s*Nr\.?)\s*:?[^\S\n]*(\d{3,12})\b/i);if(match)return String(Number(match[1]));const lines=textLines(text);for(let i=0;i<lines.length-1;i++){const head=lines[i].match(/\bPers\.\s*-\s*Nr\./i);if(!head)continue;const center=head.index+head[0].length/2,candidates=[...lines[i+1].matchAll(/\b\d{3,12}\b/g)].map(n=>({s:n[0],distance:Math.abs(n.index+n[0].length/2-center)})).filter(n=>n.distance<=5).sort((a,b)=>a.distance-b.distance);if(candidates.length===1)return String(Number(candidates[0].s));}return null;}
function proofMonth(t){const m=t.match(/^\s*Abrechnung\s+(\d\d)\.(\d{4})(?!\d)/m);const month=m?m[2]+'-'+m[1]:null;return validMonth(month)?month:null;}
function sourceLabel(kind,month,first,last=first){return `${kind==='payroll'?'Lohnabrechnung':'Monatsjournal'} ${month} · S. ${first}${last!==first?'–'+last:''}`;}
function result(month,kind,entry,notes,warnings,key){return {month,kind,reference:entry,entry:{[kind]:entry,notes:[...notes,...warnings]},warnings:[...warnings],personKey:key};}
function parsePayroll(pages){
 const current=[],retro=[];let correction=false;
 for(const page of pages){if(/^\s*Korrekturverdienstnachweis\b/m.test(page))correction=true;(correction?retro:current).push(page);}
 if(!current.length)throw Error('Das PDF besteht nur aus Nachberechnungen; Originalmonatsabrechnung erforderlich.');
 const header=current.join('\n'),lines=textLines(header),month=proofMonth(header);
 if(!month)throw Error('Abrechnungsmonat nicht eindeutig erkannt.');
 const start=lines.findIndex(l=>/^\s*Abrechnung\s+\d\d\./.test(l));
 const finish=lines.findIndex((l,i)=>i>start&&l.trimStart().startsWith('Gesamter Bruttolohn'));
 const gross=findval(lines,'Gesamter Bruttolohn'),net=findval(lines,'Nettolohn'),payout=findval(lines,'Auszahlungsbetrag');
 if(start<0||finish<0||gross==null||net==null||payout==null)throw Error('Brutto, Netto und Auszahlung konnten nicht eindeutig erkannt werden; PDF nicht importiert.');
 const warnings=[],notes=[`Abrechnungsmonat ${month}; ursprünglicher Monatsbeleg. Bank-Buchungsdatum unbekannt.`];
 const earn=[];
 for(const l of lines.slice(start+1,finish)){
  const mat=l.match(/^\s*(\d{1,4})\s+(.+?)\s{2,}/);if(!mat||!lastplus(l))continue;
  const [,code,label0]=mat,amt=lastde(l);if(amt==null)continue;
  // The actual percentage evidence is the label. Known code values only apply
  // when the document matches the documented payroll format and label.
  const label=compact(label0),h=[...l.matchAll(new RegExp('('+GER+')\\s+STD\\b','gi'))].at(-1),d=[...l.matchAll(new RegExp('('+GER+')\\s+TAG\\b','gi'))].at(-1);
  const pct=label.match(/(\d{1,3}(?:,\d{1,2})?)\s*%/);
  let rate=pct?jnum(pct[1]):null;
  if(rate==null&&PCTS[code]!=null&&LABELS[code]&&label.toLowerCase().includes(LABELS[code].slice(0,5).toLowerCase()))rate=PCTS[code];
  if(rate==null&&['512','513'].includes(code)&&/^Urlaubsgeld\b/i.test(label))rate=PCTS[code];
  if(!label||/[0-9],[0-9]{2}/.test(label))continue; // a misaligned numeric value is not a label
  const row={code,label,hours:h?num(h[1]):null,amount:amt,rate,period:code==='720'?month:null};if(d)row.days=num(d[1]);earn.push(row);
 }
 const taxable=findval(lines,'Ges. steuerpfl. Arbeitslohn'),freeSv=findval(lines,'Beitragsfreier Bezug (Wertart)'),taxreg=findval(lines,'Lohnsteuer lfd. Arbeitslohn'),taxoth=findval(lines,'Lohnsteuer Sonstiger Bezug')??0;
 const tax=taxreg!=null?sum([taxreg,taxoth]):null,svdetails={},svbase={},svparts=[];
 for(const line of lines){const q=compact(line),mm=q.match(/^(KV|RV|AV|PV)-ANA\s+(.*)/);if(mm&&lastminus(q)){const branch=mm[1].toLowerCase(),tag=mm[2],key=branch+(tag.includes('Zusatzbeitrag')?'Additional':'')+(tag.includes('lfd.')?'Regular':'Other'),val=lastde(q);if(val!=null){svdetails[key]=sum([svdetails[key]??0,val]);svparts.push(val);}}const b=q.match(/^(KV|RV|AV|PV)-Entgelt\s+lfd\. Arbeitsentgelt/);if(b){const val=lastde(q);if(val!=null)svbase[b[1]]=val;}}
 const svb=Object.values(svbase);if(svb.length&&new Set(svb).size===1)svdetails.regularBaseShownEach=svb[0];else for(const [b,v] of Object.entries(svbase))svdetails['regularBaseShown'+b]=v;
 const sv=svparts.length?sum(svparts):null;
 let base=null,bonus=null,eff=null,tariff=null;const baseLine=lines.find(l=>l.trimStart().startsWith('Zeitentgelt'));
 if(baseLine){const b=baseLine.match(new RegExp('(\\d\\d\\.\\d\\d\\.\\d{4})\\s+('+GER+')\\s+'));const r=baseLine.match(/(\d+,\d+)\s*%\s*$/),g=baseLine.match(/\bEG\s*-\s*(\d+)/);if(b){eff=germanDate(b[1]);base=num(b[2]);}if(r)bonus=num(r[1]);if(g)tariff='EG-'+g[1];}
 const wh=header.match(/Wochenarbeitszeit:\s*(\d+,\d+)/),dm=header.match(/Arbeitstage Monat\s*\/\s*Woche:\s*(\d+,\d+)\s*\/\s*(\d+,\d+)/);
 const week=wh?num(wh[1]):null,days=dm?num(dm[1]):null,dweek=dm?num(dm[2]):null;
 const baseRows=earn.filter(x=>x.code==='720'),baseWithBonus=baseRows.length===1?baseRows[0].amount:null;
 const grossOK=earn.length>0&&eq(sum(earn.map(x=>x.amount)),gross),netOK=tax!=null&&sv!=null&&eq(gross-tax-sv,net);
 let regularAfter=0,retroCredit=0,retroDeduct=0,otherCredit=0;
 const ni=lines.findIndex(l=>l.trimStart().startsWith('Nettolohn')),pi=lines.findIndex((l,i)=>i>ni&&l.trimStart().startsWith('Auszahlungsbetrag'));
 if(ni>=0&&pi>=0)for(const l of lines.slice(ni+1,pi)){let q=compact(l),v=lastde(q);if(v==null)continue;if(/^(945\s|940\s|951\s|Gesamte Arbeitgebergebühr)/.test(q)&&lastminus(q))regularAfter=sum([regularAfter,v]);else if(q.startsWith('Diff. durch Neuber.')&&lastminus(q))retroDeduct=sum([retroDeduct,v]);else if(q.startsWith('Ges. Differenz durch Neuberechnung'))retroCredit=sum([retroCredit,v]);else if(q.startsWith('Lohnsteuer-Erstattung')&&lastplus(q))otherCredit=sum([otherCredit,v]);}
 const payoutOK=eq(net-regularAfter-retroDeduct+retroCredit+otherCredit,payout);
 if(!grossOK)warnings.push('Lohnarten ergeben nicht das ausgewiesene Brutto; Summen und einzelne Positionen bitte prüfen.');
 if(!netOK)warnings.push('Arbeitnehmerabzüge ergeben nicht das ausgewiesene Netto; Abzugswerte bitte prüfen.');
 if(!payoutOK)warnings.push('Netto-Korrekturen ergeben nicht die ausgewiesene Auszahlung; Auszahlungsbetrag bitte prüfen.');
 if(base==null)warnings.push('Grundentgelt nicht erkannt; Einrichtung muss manuell geprüft werden.');
 // If the current original rows do not reconcile, they remain evidence only.
 // Hourly-rate inference requires every relevant known row to support one rate.
 let rate=null;const evidence=earn.filter(l=>l.hours>0&&['200','201','203','206','209','212','215','224','230','233','512'].includes(l.code)).map(l=>({mult:l.hours*(['200','201'].includes(l.code)?1:(l.rate??0)/100),amount:l.amount}));
 if(grossOK&&evidence.length&&evidence.every(r=>r.mult>0)){const best=evidence.slice().sort((a,b)=>b.mult-a.mult)[0],guess=round(best.amount/best.mult);if(guess>0&&evidence.every(x=>Math.abs(round(guess*x.mult)-x.amount)<=0.010001))rate=guess;}
 const dateMatch=header.match(/World Edition[^\n]*?\b(\d{2}\.\d{2}\.\d{4})\s+\d\d:\d\d/),issued= dateMatch?germanDate(dateMatch[1]):null;
 const p={gross,net,payout,tax,sv,taxable,svable:freeSv!=null?round(gross-freeSv):null,freeTax:taxable!=null?round(gross-taxable):null,freeSv,base,bonus,bonusUnit:'percent',baseWithBonus,baseModel:base!=null?'monthly':null,weeklyHours:week,daysPerWeek:dweek,daysInPayrollPeriod:days,tariffGroup:tariff,baseEffectiveFrom:eff,postedPeriod:month,paymentDate:null,issuedDate:issued,afterNetDeductions:round(net-payout),lines:earn,source:sourceLabel('payroll',month,1,current.length),taxDetails:{regular:taxreg,other:taxoth},svDetails:svdetails,sfnTaxable:findval(lines,'9100 Stpfl. Anteil SFN'),sfnSvTaxable:findval(lines,'9300 SV-pfl. Anteil SFN'),verifiedHourlyRate:rate,reconciled:{grossRows:grossOK,net:netOK,payout:payoutOK}};
 if(rate!=null)p.hourlyRateEvidence='Rechnerisch aus ausgewiesenen Mengen, Prozentsätzen und Beträgen (Cent-Präzision).';
 notes.push('Steuerfreier Anteil und Gesamt-SV-Brutto sind rechnerische Werte; individuelle SV-Bemessungsgrundlagen können abweichen.');
 if(payoutOK){p.ordinaryAfterNetDeductions=regularAfter;if(otherCredit){p.afterNetCredits=otherCredit;p.taxRefundAfterNet=otherCredit;}if(retroCredit||retroDeduct)p.retroCorrectionNet=round(retroCredit-retroDeduct);}
 // Correction documents are grouped by their own explicit month marker rather
 // than by page count; no previously stored original document is replaced.
 let segments=[],segment=null;
 for(let i=0;i<retro.length;i++){const m=proofMonth(retro[i]);if(m){segment={month:m,pages:[],first:current.length+i+1};segments.push(segment);}if(segment)segment.pages.push(retro[i]);else warnings.push('Nachberechnungsseite ohne erkannten Abrechnungsmonat ausgelassen.');}
 const changes=[];
 for(const seg of segments){const cl=textLines(seg.pages.join('\n')),cm=seg.month;
  function correctedAfter(prefix){for(let i=0;i<cl.length-1;i++){if(cl[i].trimStart().startsWith(prefix)&&/storno/i.test(cl[i])&&/\bneu\b/i.test(cl[i+1]))return lastde(cl[i+1]);}return null;}
  const oldnet=findval(cl,'Nettolohn'),newnet=correctedAfter('Nettolohn'),originalNet=oldnet!=null&&oldnet<0?-oldnet:null;
  const change={period:cm,postedPeriod:month,source:sourceLabel('payroll',cm,seg.first,seg.first+seg.pages.length-1),originalNet,correctedNet:newnet,netDifference:newnet!=null&&originalNet!=null?round(newnet-originalNet):null,correctedTaxRegular:correctedAfter('Lohnsteuer lfd. Arbeitslohn'),correctedTaxOther:correctedAfter('Lohnsteuer Sonstiger Bezug'),correctedKvAdditionalRegular:correctedAfter('KV-ANA lfd. Entgelt Zusatzbeitrag'),correctedKvAdditionalOther:correctedAfter('KV-ANA EGA Zusatzbeitrag'),grossUnchanged:null,originalGross:null,correctedGross:null,grossDifference:null};
  const gi=cl.findIndex(l=>l.trimStart().startsWith('Gesamter Bruttolohn'));if(gi>=0){const val=lastde(cl[gi]);if(val!=null&&val<0&&/storno/i.test(cl[gi])&&/\bneu\b/i.test(cl[gi+1]||'')){const after=lastde(cl[gi+1]);if(after!=null){change.originalGross=-val;change.correctedGross=after;change.grossDifference=round(after+val);change.grossUnchanged=eq(after,-val);}}else if(val!=null&&val>=0)change.reportedGross=val;}
  changes.push(change);
 }
 if(changes.length){p.retroCorrections=changes;notes.push('Nachberechnungen werden getrennt dokumentiert; ursprüngliche Monatswerte bleiben unverändert.');if(changes.some(c=>c.correctedNet==null&&c.correctedGross==null&&c.reportedGross==null))warnings.push('Mindestens eine Nachberechnung enthält keine sicher erkannten Korrekturbeträge.');}
 return result(month,'payroll',p,notes,warnings,privateKey(header));
}
function parseJournal(pages){
 const text=pages.join('\n'),lines=textLines(text),monthRe=new RegExp('^\\s*('+MONTHS.join('|')+')\\s+(\\d{4})\\s*$','gm'),found=[...text.matchAll(monthRe)].map(m=>m[2]+'-'+String(MONTHS.indexOf(m[1])+1).padStart(2,'0'));
 const unique=[...new Set(found)];if(unique.length!==1||!validMonth(unique[0]))throw Error('Monatsjournal-Zeitraum nicht eindeutig erkannt.');const month=unique[0];
 const periodLines=lines.filter(l=>l.trimStart().startsWith('Periodensumme'));if(periodLines.length!==1)throw Error('Periodensumme nicht eindeutig erkannt.');
 const vals=periodLines[0].match(new RegExp(JNUM,'g'))?.map(jnum)||[];if(vals.length<4||vals.slice(0,4).some(v=>!Number.isFinite(v)))throw Error('Periodensumme unvollständig.');
 const [booked,target,change,end]=vals,warnings=[],notes=['Journal-Brutto sind gutgeschriebene Stunden einschließlich Urlaub/T-ZUG/Fortbildung; keine reine Anwesenheitsdauer. Ist-Arbeitszeit bleibt unbekannt.','Zeitkonto-Differenz ist Journalwert DiffNt, nicht notwendigerweise Brutto minus Soll. Journal weist Stunden, keine Euro-Beträge aus.'];
 const hi=lines.findIndex(l=>l.includes('Übertrg')&&l.includes('LA201')&&l.includes('Soll'));if(hi<0)throw Error('Journal-Kontospalten nicht erkannt.');
 const heads=[...lines[hi].matchAll(/\S+/g)],footerLine=lines.slice(hi+1).find(l=>/\d+[,.]\d{2}/.test(l));if(!footerLine)throw Error('Journal-Kontowerte nicht erkannt.');
 const counts={},keys=heads.map(m=>{let k=m[0];counts[k]=(counts[k]??0)+1;return k+(['Urlaub','T-ZUG'].includes(k)?counts[k]:'');}),foot={};let reliable=true;
 for(const n of footerLine.matchAll(new RegExp(JNUM,'g'))){const center=n.index+n[0].length/2;const distances=heads.map(h=>Math.abs(h.index+h[0].length/2-center));const i=distances.indexOf(Math.min(...distances));if(keys[i] in foot||distances[i]>8){reliable=false;break;}foot[keys[i]]=jnum(n[0]);}
 if(!eq(foot.Soll,target)||!Number.isFinite(foot['Übertrg']))reliable=false;
 if(!reliable)warnings.push('Journal-Kontospalten nicht sicher zugeordnet. Einzelkonten und Lohnarten nicht übernommen.');
 else if(foot.Urlaub2==null||foot['T-ZUG3']==null)notes.push('Leere Felder für verbrauchte Urlaub-/T-ZUG-Tage werden als unbekannt belassen, nicht als Null geraten.');
 const grouped=new Map();for(const line of lines.slice(0,hi)){const m=line.match(/^\s*(?:(?:Mo|Di|Mi|Do|Fr|Sa|So)\s+)?(\d{1,2})\s+\d{4}\s*\|/);if(m){const day=Number(m[1]);if(day>=1&&day<=31){if(!grouped.has(day))grouped.set(day,[]);grouped.get(day).push(line);}}}
 const abscredit={};let processed=0;for(const ls of grouped.values()){const combined=ls.join(' ');let dbook=null;for(const l of ls){const m=l.match(new RegExp('\\|\\s*('+JNUM+')\\s+('+JNUM+')\\s+('+JNUM+')\\s+('+JNUM+')'));if(m)dbook=jnum(m[1]);}if(dbook==null)continue;processed=sum([processed,dbook]);let name=null;if(/\*\s*URL\b/.test(combined))name='Urlaub';else if(/\*\s*TZU\b/.test(combined))name=combined.includes('1.HT')?'T-ZUG/Feiertag (geteilt)':'T-ZUG';else if(/\*\s*FOB\b/.test(combined))name='Fortbildung';else if(/\*\s*(?:KR|KRA)\b/.test(combined))name='Krank';else if(/\*\s*ZA\b/.test(combined))name='Zeitausgleich';if(name)abscredit[name]=sum([abscredit[name]??0,dbook]);}
 const presence=grouped.size&&eq(processed,booked)?round(booked-sum(Object.values(abscredit))):null;
 if(presence==null)warnings.push('Tageswerte nicht vollständig auf die Journal-Bruttosumme abgestimmt; keine abgeleiteten Anwesenheitsstunden.');else notes.push('presenceBooked ist Brutto abzüglich ausdrücklich gekennzeichneter Abwesenheitsgutschriften und kein Rohzeitwert aus Kommen/Gehen.');
 const resultLines=[];if(reliable)for(const [code,hours] of Object.entries(foot)){if(/^LA\d+$/.test(code)){const n=code.slice(2);resultLines.push({code,label:code+(LABELS[n]?' · '+LABELS[n]:''),hours,amount:null,rate:PCTS[n]??null,period:month});}else if(code==='Bereit')resultLines.push({code,label:'Bereit · Rest.Nt',hours,amount:null,rate:null,period:month});}
 const dm=text.match(/\b(?:Mo|Di|Mi|Do|Fr|Sa|So)\s+(\d\d\.\d\d\.\d\d)\s+\d{1,2}:\d\d\s+Monatsjournal/),issued=dm?germanDate(dm[1]):null;
 const j={target,actual:null,booked,presenceBooked:presence,balanceStart:reliable?foot['Übertrg']:null,balanceEnd:end,balanceChange:change,lines:resultLines,absenceCredits:presence==null?{}:abscredit,vacationDaysUsed:reliable?(foot.Urlaub2??null):null,vacationDaysRemaining:reliable?(foot.Urlaub1??null):null,tzugDaysUsed:reliable?(foot['T-ZUG3']??null):null,tzugDaysRemaining:reliable?(foot['T-ZUG2']??null):null,source:sourceLabel('journal',month,1,pages.length),period:month,issuedDate:issued};
 return result(month,'journal',j,notes,warnings,privateKey(text));
}
export function parseDocument(text){
 let pages=Array.isArray(text)?text:typeof text==='string'?text.split('\f'):null;if(!pages||pages.length>300||pages.some(p=>typeof p!=='string')||pages.reduce((n,p)=>n+p.length,0)>5e6)throw Error('Ungültiger oder zu umfangreicher PDF-Text.');
 pages=pages.map(p=>p.replace(/\r\n?/g,'\n').replace(/[\u00a0\u202f]/g,' ').replace(/\u00ad/g,'').replace(/\u2212/g,'-')).filter(p=>p.trim());if(!pages.length)throw Error('Kein durchsuchbarer PDF-Text. Gescanntes Dokument oder leere Datei.');
 const joint=pages.join('\n');
 if(/\bMonatsjournal\b/.test(joint)&&/^\s*Periodensumme/m.test(joint))return parseJournal(pages);
 if(/^\s*Abrechnung\s+\d\d\.\d{4}/m.test(joint)&&/Gesamter Bruttolohn/.test(joint)&&/Nettolohn/.test(joint))return parsePayroll(pages);
 throw Error('Unbekanntes Dokumentformat. Unterstützt werden die erkannten Lohnabrechnungen und Monatsjournale mit auslesbarem Text.');
}
function canonical(x){if(Array.isArray(x))return x.map(canonical);if(x&&typeof x==='object'){const out={};for(const k of Object.keys(x).sort())if(k!=='source'&&k!=='issuedDate')out[k]=canonical(x[k]);return out;}return x;}
export function combineDocuments(parsedList){
 if(!Array.isArray(parsedList))throw Error('Ungültige Dokumentliste.');
 const people=new Set(parsedList.map(x=>x.personKey).filter(Boolean));if(people.size>1)throw Error('Unterschiedliche Personalnummern erkannt. Bitte nur Dokumente derselben Person auswählen.');
 const warnings=[],groups=new Map(),months={};let duplicateCount=0,conflictCount=0;
 if(parsedList.some(x=>!x.personKey))warnings.push('Nicht in allen PDFs konnte die Personalnummer gelesen werden. Bitte prüfen, dass alle Dokumente zu einer Person gehören.');
 for(const p of parsedList){if(!validMonth(p.month)||!['payroll','journal'].includes(p.kind)||!p.entry?.[p.kind])throw Error('Ungültiges Parser-Ergebnis.');let key=p.month+'/'+p.kind;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);}
 for(const pp of groups.values()){const p=pp[0],repr=JSON.stringify(canonical(p.entry[p.kind]));if(pp.some(x=>JSON.stringify(canonical(x.entry[x.kind]))!==repr)){conflictCount+=pp.length;warnings.push(`${p.month}: widersprüchliche ${p.kind==='payroll'?'Lohnabrechnungen':'Monatsjournale'} nicht übernommen. Bitte separat prüfen.`);continue;}
  duplicateCount+=pp.length-1;if(!months[p.month])months[p.month]={notes:[]};months[p.month][p.kind]=structuredClone(p.entry[p.kind]);months[p.month].notes=[...new Set([...months[p.month].notes,...pp.flatMap(x=>x.entry.notes||[])])];}
 if(duplicateCount)warnings.push(`${duplicateCount} identische(r) Beleg(e) zusammengefasst.`);
 // Reconcile labor codes against exactly one preceding journal, without moving
 // unmatched wage lines to any assumed reference month.
 for(const [month,val] of Object.entries(months)){const p=val.payroll,before=previous(month),j=months[before]?.journal;if(!p||!j)continue;const journalmap=Object.fromEntries((j.lines||[]).map(x=>[x.code.replace(/^LA/,''),x.hours]));const grouped={};for(const l of p.lines)if(l.hours!=null&&LABELS[l.code]){if(!grouped[l.code])grouped[l.code]=[];grouped[l.code].push(l);}const matched=[],combined=[],different=[];
  for(const [code,ls] of Object.entries(grouped)){const total=sum(ls.map(x=>x.hours)),hours=journalmap[code];if(hours!=null&&eq(total,hours)){matched.push(code);for(const l of ls){l.period=before;l.periodEvidence='Exakter Journal-Stundenabgleich';}}
   else if(['200','224'].includes(code)&&journalmap.Bereit!=null&&eq(total,(hours??0)+journalmap.Bereit)){combined.push(code);for(const l of ls){l.period=before;l.periodEvidence='Exakter Abgleich Journal-LA plus Bereit-Zeit; Zuordnung rechnerisch';l.journalMatch='LA'+code+' + Bereit';}}
   else if(hours!=null){different.push(code);for(const l of ls){l.expectedPeriod=before;l.journalHours=hours;l.hoursDelta=round(total-hours);}}}
  if(matched.length)val.notes.push(`Lohnarten ${matched.join(', ')} stimmen exakt mit Journal ${before} überein; Leistungsmonat rechnerisch zugeordnet.`);
  if(combined.length)val.notes.push(`Lohnarten ${combined.join(', ')} stimmen mit Journal-LA plus Bereit-Zeit (${before}) überein; rechnerische Zuordnung.`);
  if(different.length)val.notes.push(`Lohnarten ${different.join(', ')} weichen vom Journal ${before} ab; Leistungsmonat bleibt unbekannt.`);
 }
 for(const [month,val] of Object.entries(months)){const p=val.payroll;if(!p)continue;for(const c of p.retroCorrections||[]){const earlier=months[c.period]?.payroll;if(earlier){if(c.grossDifference==null&&earlier.gross!=null&&c.reportedGross!=null){c.originalGross=earlier.gross;c.correctedGross=c.reportedGross;c.grossDifference=round(c.reportedGross-earlier.gross);c.grossUnchanged=eq(c.reportedGross,earlier.gross);}earlier.laterCorrections??=[];earlier.laterCorrections.push(structuredClone(c));months[c.period].notes.push(`Spätere Nachberechnung mit Abrechnung ${month}; ursprünglicher Monatsbeleg bleibt unverändert.`);}}if(p.retroCorrections?.length&&p.retroCorrections.every(c=>c.grossDifference!=null))p.retroCorrectionsGrossImpact=sum(p.retroCorrections.map(c=>c.grossDifference));}
 return {format:'shiftvario-reference-v1',months,warnings,duplicateCount,conflictCount};
}
