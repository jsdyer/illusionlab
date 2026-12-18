import {saveCard} from './card.mjs';
import {bounds, fields, parse, project, reviewScenes, share, solve, unit, unitsPerDisplay, validate} from './model.mjs';
import {scenes} from './config.mjs';

const $=id=>document.getElementById(id);
const write=(id,value)=>$(id).textContent=value;
const point=(x,y)=>'translate('+x+' '+y+')';
const path=(id,d)=>$(id).setAttribute('d',d);
const number=(x,places=2)=>String(+x.toFixed(places));
const readable=x=>x!==0 && Math.abs(x)<.001 ? Number(x.toPrecision(3)).toString() : number(x,3);
const labels={width:'Width',near:'Near distance',height:'Height',far:'Far distance',eye:'Lens height',base:'Far base',zoom:'Focal length',goal:'Target ratio'};
const names={coast:['Palm length','Tower height'], hiker:['Mug diameter','Hiker height'],tree:['Book width','Tree height'],custom:['Prop width','Subject height']};
let active, imperial=false, showingPlan=false;
const value=(key,v=active[key])=>Number((v/unitsPerDisplay(key,imperial)).toPrecision(9));
const measure=(key,v)=>readable(value(key,v))+' '+unit(key,imperial);
const metres=v=>measure('near',v);
function angle(v){
  return Math.abs(v)<.005 ? 'Level' : number(v,2)+'°';
}
function drawPhoto(p) {
  const y=600*(1-p.bottomY), top=600*(1-p.topY);
  const width=900*p.spanX;
  const prop=$('scene-prop'), subject=$('scene-subject');
  prop.setAttribute('href','#'+active.art+'-prop');
  subject.setAttribute('href','#'+active.art+'-subject');
  prop.setAttribute('transform',point(450,y)+' scale('+(width/100)+')');
  subject.setAttribute('transform',point(450,y)+' scale('+6*p.frameHeight+')');
  const vertical='M450 '+top+'V'+y+'m-13 0h26M437 '+top+'h26';
  const horizontal='M'+(450-width/2)+' '+y+'h'+width+'m0-13v26M'+(450-width/2)+' '+(y-13)+'v26';
  path('span',horizontal);
  path('rise',vertical);
  path('outline',vertical+' '+horizontal);
  $('photo').setAttribute('aria-label',active.title+'. The subject is '+readable(p.ratio)+' times the prop width in the photo. '+$('framing').textContent);
}
function drawSide(p){
  const {eye,base,height,near,far}=active;
  const low=Math.min(0,base), high=Math.max(eye,base+height);
  const y=z=>410-305*(z-low)/(high-low);
  // Both distances are separately compressed. Preserve actual elevations at each plane.
  const lens=y(eye), top=y(base+height), bottom=y(base);
  const segment='M101 '+lens+' L370 ';
  path('ground','M36 '+y(0)+' H860');
  path('centre','M101 '+lens+' H863');
  path('ray-top',segment+y(eye+(base+height-eye)*near/far)+' L765 '+top);
  path('ray-base',segment+y(p.contact)+' L765 '+bottom);
  path('plan-far','M765 '+top+' V'+bottom);
  $('tripod').setAttribute('transform',point(88,lens));
  $('plan-near').setAttribute('transform',point(370,y(p.contact)));
  write('side-near',metres(near));
  write('side-far',metres(far));
  $('diagram').setAttribute('aria-label','Side view with compressed spacing. Set the prop '+metres(near)+' from the lens at '+metres(p.contact)+' above the camera ground. Subject distance '+metres(far)+'.');
}
function view(plan){
  showingPlan=plan;
  for(const [button,svg,on] of [['camera','photo',!plan],['side','diagram',plan]]){
    $(button).setAttribute('aria-pressed',String(on));
    $(svg).toggleAttribute('hidden',!on);
  }
  $('guides').disabled=plan;
}
function fieldCard(p){
  const {width,height,eye,far,base,near,zoom}=active;
  const instructions=[
    'Set the lens '+metres(eye)+' above the ground. Keep the camera level in landscape orientation at '+zoom+' mm equivalent.',
    'Line up a subject '+metres(height)+' tall at '+metres(far)+' from the lens. Its base is '+(base===0?'level with the camera ground':metres(Math.abs(base))+(base<0?' below':' above')+' the camera ground')+'.',
    'Place the '+measure('width',width)+' prop '+metres(near)+' from the lens. Set its top edge '+metres(Math.abs(p.contact))+(p.contact<0?' below':' above')+' the camera ground.',
    active.cue
  ];
  $('steps').replaceChildren(...instructions.map(text=>{
    const item=document.createElement('li');
    item.textContent=text;
    return item;
  }));
  const data=[
    ['Prop from subject',metres(far-near)],
    ['Angle to base',angle(p.contactAngle)],
    ['Angle to top',angle(p.topAngle)],
    ['Field of view (H × V)',number(p.horizontalField,1)+'° × '+number(p.verticalField,1)+'°'],
    ['Prop width in frame',readable(p.spanX*100)+'%'],
    ['Subject height in frame',readable(p.frameHeight*100)+'%']
  ];
  $('details').replaceChildren(...data.flatMap(([name,val])=>{
    const dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=name;
    dd.textContent=val;
    return [dt,dd];
  }));
}

function configureMove(){
  // Use a logarithmic slider for useful fine control around the entered distance.
  const {near,far}=active;
  const lo=Math.max(bounds.near[0],near/4);
  const hi=Math.min(bounds.near[1],far-(far-near)*.01,near*4);
  $('move').dataset.low=lo;
  $('move').dataset.high=hi;
  $('move').value=1000*Math.log(near/lo)/Math.log(hi/lo);
}

function warn(text=''){
  $('error').hidden=!text;
  write('error',text);
}
function render(adjust=true){
  const bad=validate(active);
  for(const key of fields)$(key).setAttribute('aria-invalid',String(key===bad || bad==='order'&&['near','far'].includes(key)));
  for(const id of ['move','match-near','match-far','fit','copy','print','save']) $(id).disabled=!!bad;
  $('manual').hidden=true;
  $('invalid').hidden=!bad;
  $('instructions').hidden=!!bad;
  write('share-status','');
  write('hint','Enter 1 for equal lengths. Choose which distance to change.');
  write('focal',active.zoom+' mm');
  warn();
  if(bad){
    const limits=bounds[bad];
    warn(bad==='order'?'Place the far subject beyond the near prop.':
      labels[bad]+' must be between '+measure(bad,limits[0])+' and '+measure(bad,limits[1])+'.');
    for (const id of ['ratio','edge','angle','framing','near-live'])write(id,'—');
    $('photo').setAttribute('aria-label','Invalid setup');
    $('diagram').setAttribute('aria-label','Invalid setup');
    return;
  }
  if(adjust)configureMove();
  $('move').setAttribute('aria-valuetext',metres(active.near)+' from lens');
  const p=project(active);
  write('near-live',metres(active.near));
  write('ratio',readable(p.ratio)+'×');
  write('edge',metres(p.contact));
  write('angle',angle(p.contactAngle));
  const tiny=p.frameHeight<.01 || p.spanX<.01;
  const issue=!p.fits || p.contact<0 || tiny;
  $('framing').classList.toggle('warning',issue);
  const guidance=[
    p.contact<0?'The prop edge falls below the camera ground. Check the terrain or raise the lens.':'',
    p.fits ? 'Both measured lengths fit.' : p.fit ?
      'Part of a measured length is cropped. Try Fit frame or zoom out.' :
      'Too large for this frame. Increase distances or adjust heights.',
    tiny?'A measured length fills under 1% of the frame. Try moving that object closer.':'',
    $('guides').checked && !showingPlan?'Gold shows prop width. White shows subject height.':''
  ];
  write('framing',guidance.filter(Boolean).join(' '));
  drawPhoto(p);
  drawSide(p);
  fieldCard(p);
}

function setInputs(){
  for(const key of fields)$(key).value=value(key);
  for(const node of document.querySelectorAll('[data-unit]')){
    node.textContent='('+unit(node.dataset.unit,imperial)+')';
  }
  write('units',imperial?'Use m/cm':'Use ft/in');
  $('units').setAttribute('aria-label',imperial?'Use metres and centimetres':'Use feet and inches');
  write('base-tip','Height above the ground at the camera. Enter 0 for level ground. Use a minus sign for a lower base.');
}
function select(state){
  active={...state};
  for(const b of $('presets').children)b.setAttribute('aria-pressed',String(b.dataset.preset===active.id));
  write('shot-title',active.title);
  write('instruction',active.cue);
  const [prop,subject]=names[active.art];
  write('prop-name',prop);
  write('subject-name',subject);
  setInputs();
  render();
}
function openLink(){
  const parsed=parse(location.hash,scenes);
  if(parsed){
    imperial=parsed.imperial;
    select(parsed.state);
  }else if(!active||location.hash.startsWith('#scene=')){
    select(scenes[0]);
    if(location.hash.startsWith('#scene='))warn('This setup link is invalid. Showing the first example.');
  }
}
function match(key){
  const next=solve(active,key);
  if(next===null){
    warn('That target cannot keep the prop in front within the distance limits. Change the target or object sizes.');
    return;
  }
  active[key]=next;
  $(key).value=value(key);
  render();
  write('hint',labels[key]+' set to '+measure(key,next)+'. Target '+readable(active.goal)+'×.');
}

function init(){
  for(const [i,scene] of reviewScenes(scenes).entries()){
    const button=document.createElement('button');
    button.dataset.preset=scene.id;
    const index=document.createElement('span');
    index.textContent=String(i+1).padStart(2,'0');
    button.append(index,scene.label);
    button.onclick=()=>{view(false);select(scene);};
    $('presets').append(button);
  }
  $('camera').onclick=()=>{view(false);render();};
  $('side').onclick=()=>{view(true);render();};
  $('guides').onchange=()=>{
    $('marks').setAttribute('visibility',$('guides').checked?'visible':'hidden');
    render();
  };
  $('measures').onsubmit=e=>e.preventDefault();
  $('reset').onclick=()=>select(scenes.find(s=>s.id===active.id));
  $('units').onclick=()=>{
    if(validate(active)){warn('Correct the measurements before changing units.');return;}
    imperial=!imperial;
    setInputs();
    render();
  };
  for(const key of fields)$(key).oninput=()=>{
    active[key]=$(key).valueAsNumber*unitsPerDisplay(key,imperial);
    render();
  };
  $('move').oninput=()=>{
    const {low,high}=$('move').dataset;
    const n=+low*(high/low)**(+$('move').value/1000);
    active.near=Math.max(+low,Math.min(+high,Number(n.toPrecision(4))));
    $('near').value=value('near');
    render(false);
  };
  $('match-near').onclick=()=>match('near');
  $('match-far').onclick=()=>match('far');
  $('fit').onclick=()=>{
    const result=project(active).fit;
    if(result===null){warn('Even 12 mm leaves too little margin. Increase distances or adjust heights.');return;}
    active.zoom=result;
    $('zoom').value=result;
    render();
  };
  $('copy').onclick=async()=>{
    const address=new URL(location.pathname,location.origin);
    address.hash=share(active,imperial);
    try{
      await navigator.clipboard.writeText(address.href);
      write('share-status','Setup link copied.');
    }catch{
      $('manual').hidden=false;
      $('manual-url').value=address.href;
      $('manual-url').select();
    }
  };
  $('save').onclick=async()=>{
    try{
      await saveCard({
        image:$(showingPlan?'diagram':'photo'), title:active.title, id:active.id,
        notes:Array.from($('steps').children,item=>item.textContent),
        stats:[['Height ÷ width',$('ratio').textContent],['Prop edge',$('edge').textContent],['Angle to base',$('angle').textContent]],
        guidance:$('framing').textContent
      });
      write('share-status','PNG prepared. Check your downloads.');
    }catch{
      write('share-status','Could not create the PNG. Use Print / PDF to keep a copy.');
    }
  };
  $('print').onclick=()=>window.print();
  window.addEventListener('hashchange',openLink);
  openLink();
  $('planner').hidden=false;
  $('loading').hidden=true;
}
try{
  init();
}catch(e){
  write('loading','Could not open the planner. Reload or try the worked example below.');
  throw e;
}
