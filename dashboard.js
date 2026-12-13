const $ = id => document.getElementById(id);
const modal = document.querySelector('dialog');
const money = n => 'R' + n.toLocaleString('en-US').replaceAll(',', ' ');
const sum = (rows, key) => rows.reduce((total,row)=>total+row[key],0);
const areas = ['All areas', ...new Set(register.map(r=>r.area))];
const initial = new URLSearchParams(location.search).get('area');
let area = areas.includes(initial) ? initial : areas[0];
const cases = {
  'SW-014': {item:'Tuition', amount:5800, due:'10 March', source:'Award letter p. 2 and March invoice, line 1'},
  'AX-003': {item:'Accommodation', amount:4200, due:'12 March', source:'Residence invoice, line 1 and payment log'},
  'SW-021': {item:'Proof of registration', source:'Registration checklist, item 2'},
  'AX-007': {item:'Results statement', source:'Academic checklist, item 3'},
  'SW-008': {item:'28 March', source:'Award letter, renewal clause'},
  'DP-011': {item:'31 March', source:'Award letter, renewal clause'}
};
const labels = {payment:'Overdue payment', document:'Missing document', renewal:'Renewal due', clear:'Up to date'};
const key = 'dasher.practice.v1';
let historyLog = JSON.parse(sessionStorage.getItem(key) || '[]');
const actions = {correct:'Corrected tuition from R8 500 to R5 800',hold:'Referred to finance',payment:'Recorded payment',document:'Verified document',renewal:'Completed renewal review'};
function records(){
  return register.map(r=>{
    const events=historyLog.filter(e=>e.id===r.id).map(e=>e.action);
    const done=events.includes(r.issue);
    return {...r, status:done||!r.issue?'clear':r.issue, corrected:events.includes('correct'),
      held:events.includes('hold'), paid:r.paid+(events.includes('payment')?cases[r.id].amount:0)};
  });
}
let page=0, filtered=[];
const size=7;
const scope = () => records().filter(r=>area===areas[0]||r.area===area);
const match = (r,status) => status==='all'||(status==='open'?r.status!=='clear':r.status===status);
const button = (text,attrs) => `<button ${attrs}>${text}</button>`;
const badge = r => `<span class="badge ${r.status}">${labels[r.status]}</span>`;
function render(){
  $('back').href='index.html?area='+encodeURIComponent(area)+'#dashboard';
  $('changes').textContent=historyLog.length;
  $('areas').innerHTML=areas.map(a=>button(a,`data-area="${a}" aria-pressed="${area===a}"`)).join('');
  const rows=scope();
  $('metrics').innerHTML=[['all','Sponsored students'],['payment','Overdue payments'],['document','Missing documents'],['renewal','Renewals due']].map(([value,label])=>
    button(`<span>${label}</span><b>${rows.filter(r=>match(r,value)).length}</b><i>↗</i>`,`data-filter="${value}" aria-pressed="${$('status').value===value}"`)).join('');
  const students=records(), awards=sum(students,'award'), paid=sum(students,'paid'), budget=1200000;
  $('left').textContent=money(budget-awards)+' available';
  $('budget').innerHTML=`<div class="track"><div style="width:${awards/budget*100}%"><div style="width:${paid/awards*100}%"></div></div></div>
    ${facts([['Total budget',money(budget)],['Signed awards',money(awards)],['Paid to date',money(paid)],['Still committed',money(awards-paid)]])}`;
  list();
}
function list(){
  const term=$('search').value.toLowerCase().trim();
  filtered=scope().filter(r=>match(r,$('status').value)&&[r.id,r.name,r.institution].some(s=>s.toLowerCase().includes(term)))
    .sort((a,b)=>Number(a.status==='clear')-Number(b.status==='clear')||a.id.localeCompare(b.id));
  page=Math.min(page,Math.max(0,Math.ceil(filtered.length/size)-1));
  const start=page*size, rows=filtered.slice(start,start+size);
  $('list').innerHTML=rows.map(r=>button(`<span><b>${r.name}</b><sub>${r.id}</sub></span><span>${r.area}</span><span>${money(r.award)}</span>${badge(r)}`,`class="student" data-id="${r.id}"`)).join('')||
    '<p>No matching students. <button data-filter="all">Clear filters</button></p>';
  $('range').textContent=filtered.length?`${start+1}–${start+rows.length} of ${filtered.length} students`:'0 students';
  $('prev').disabled=!page;
  $('next').disabled=start+size>=filtered.length;
  $('csv').disabled=!filtered.length;
}
function filter(value){
  $('search').value='';
  $('status').value=value;
  page=0;
  render();
}
function facts(entries){
  return '<dl>'+entries.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')+'</dl>';
}
function open(kind,title,body){
  $('kind').textContent=kind;
  $('title').textContent=title;
  $('body').innerHTML=body;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  $('close').focus();
}
function task(r){
  const c=cases[r.id];
  if(r.status==='clear')return '<p>All checks are up to date. Future instalments remain scheduled.</p>';
  const act=(action,text)=>button(text,`class="primary" data-act="${action}" data-student="${r.id}"`);
  let content;
  if(r.issue==='payment'){
    const mismatch=r.id==='SW-014'&&!r.corrected;
    content=`<h3>${c.item} · Due ${c.due}</h3>${facts([['Register',money(mismatch?8500:c.amount)],['Invoice',money(c.amount)]])}`;
    content+=mismatch?`<p>The signed award confirms R5 800. The register is R2 700 too high.</p>
      ${act('correct','Approve correction')}${r.held?'<p>On hold for finance review.</p>':act('hold','Hold for finance')}`:
      `<p>${r.corrected?'Amount corrected. ':''}Practise logging a transfer already made by finance. No money moves.</p>${act('payment','Record '+money(c.amount)+' as paid')}`;
  }else if(r.issue==='document'){
    content=`<h3>${c.item}</h3><p>Imagine the student has sent the missing file and you have checked it.</p>${act('document','Mark document verified')}`;
  }else{
    content=`<h3>Review due ${c.item}</h3><p>Check the results and next term’s fees. Completing this review does not grant a new award.</p>${act('renewal','Complete review')}`;
  }
  return `<div class="task">${content}<p>Source · ${c.source}</p></div>`;
}
function profile(id){
  const r=records().find(s=>s.id===id);
  open(r.id+' / '+r.area,r.name,`${badge(r)}<p>${r.institution}<br>${r.course} · Year ${r.year}</p>
    ${facts([['Annual award',money(r.award)],['Paid to date',money(r.paid)],['Committed balance',money(r.award-r.paid)]])}
    ${task(r)}<p>Sources · 2026 bursary register and payment log, ${r.id}</p>${activity(historyLog.filter(e=>e.id===id))}`);
}
function activity(events){
  return events.length?'<h3>Latest changes</h3>'+events.slice().reverse().map(e=>`<p>${e.id} · ${actions[e.action]}</p>`).join(''):'';
}
const prompts=['How many students do we sponsor?','Which payments are overdue?','Who owes us documents?','Who needs a renewal review?','How much funding is left?'];
$('questions').innerHTML=prompts.map((q,i)=>button(q+' <span>→</span>',`data-ask="${i}"`)).join('');
function ask(i){
  const type=['all','payment','document','renewal'][i];
  if(i===4){
    open('All areas / Annual budget',prompts[i],'<h3>'+$('left').textContent+'</h3>'+$('budget').innerHTML+'<p>Source · Annual budget less signed awards. Unpaid instalments are already committed.</p>');
    return;
  }
  const rows=scope().filter(r=>match(r,type));
  const source=['Bursary register','Payment log and due dates','Document checklist','Award review dates'][i];
  const details=i===0?facts(areas.slice(1).filter(a=>area===areas[0]||a===area).map(a=>[a,rows.filter(r=>r.area===a).length])):
    rows.map(r=>button(r.name+' · '+cases[r.id].item+' ↗',`class="result" data-id="${r.id}"`)).join('');
  open(area+' / 15 March',prompts[i],`<h3>${rows.length} ${rows.length===1?'student':'students'}</h3>${details}
    <p>Source · ${source} for ${area===areas[0]?'all areas':area}.</p>${button('Show in register','class="primary" data-filter="'+type+'"')}`);
}
$('close').onclick=()=>modal.close();
$('search').oninput=()=>{page=0;list()};
$('status').onchange=()=>{page=0;render()};
$('prev').onclick=()=>{page--;list()};
$('next').onclick=()=>{page++;list()};
$('log').onclick=()=>open('This tab','Demo activity',activity(historyLog)||'<p>No changes yet. Open SW-014 to try a correction.</p>');
$('reset').onclick=()=>open('Practice session','Reset all changes?','<p>This restores the original 52 records and clears your demo activity.</p><button class="primary" data-reset>Reset all changes</button>');
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(d.area){area=d.area;filter('all')}
  if(d.filter){modal.close();filter(d.filter);document.querySelector('.records').scrollIntoView({block:'nearest'})}
  if(d.id)profile(d.id);
  if(d.ask!==undefined)ask(+d.ask);
  if(d.act){
    historyLog.push({id:d.student,action:d.act});
    sessionStorage.setItem(key,JSON.stringify(historyLog));
    render();
    profile(d.student);
  }
  if('reset' in d){
    historyLog=[];
    sessionStorage.removeItem(key);
    area=areas[0];
    filter('all');
    modal.close();
  }
});
$('csv').onclick=()=>{
  const rows=[['ID','Name','Area','Institution','Course','Year','Award ZAR','Paid ZAR','Status'],...filtered.map(r=>[r.id,r.name,r.area,r.institution,r.course,r.year,r.award,r.paid,labels[r.status]])];
  const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download='fictional-bursaries.csv';
  a.click();
  URL.revokeObjectURL(a.href);
};
render();
