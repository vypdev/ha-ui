import assert from 'node:assert/strict';
import type {Page} from 'playwright';
import type {HaToast} from '@vypdev/ha-ui/toast';
import type {ToastState} from '@vypdev/ha-ui/toast-contracts';
import {transientView, transientFrames, isolatedTransientState} from './transient-visual.ts';
import {exerciseInstalledTransient, qualifyPackedTransient} from './transients.ts';

type View = {id:string; rtl?:boolean; narrow?:boolean; inline?:boolean; bottomOffset?:number};
const views: readonly View[] = [
  {id:'viewport'},
  {id:'offset',bottomOffset:32},
  {id:'narrow',narrow:true},
  {id:'inline',inline:true},
  {id:'narrow-inline',inline:true,narrow:true},
  {id:'rtl',rtl:true},
];

async function arrange(page:Page,reference:boolean,view:View){
  await transientView(page,view);
  const height=view.narrow?400:680;
  await page.setViewportSize({width:view.narrow?320:960,height});
  const state:ToastState={message:'Settings saved',announceText:'',tone:'status',placement:view.inline?'inline':'viewport',
    open:true,actionLabel:'',dismissLabel:'',timeoutMs:0,bottomOffset:view.bottomOffset??0};
  return page.evaluate(async({reference,view,height,state})=>{
    const root=document.documentElement;
    root.style.height=height+'px';
    root.style.setProperty('--scale-direction',view.rtl?'-1':'1');
    root.style.setProperty('--safe-width','100vw');
    document.body.style.paddingInline=view.inline&&view.narrow?'0px':'';
    const fixture=document.getElementById('fixture')!;
    fixture.style.display='block';
    if(view.inline)fixture.style.width='min(660px,100%)';
    const host=document.createElement(reference?'ha-toast':'vyp-ha-toast') as HaToast&{show:()=>Promise<void>};
    host.style.setProperty('--ha-animation-duration-fast','0ms');
    host.style.setProperty('--vyp-ha-motion-duration','0ms');
    if(reference)Object.assign(host,{labelText:state.message,timeoutMs:0,stacked:view.inline===true,bottomOffset:state.bottomOffset});
    else host.state=state;
    fixture.replaceChildren(host);
    if(reference)await host.show();
    else await host.updateComplete;
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    const panel=host.shadowRoot!.querySelector('.toast')!;
    const {x,y,width,height:blockSize}=panel.getBoundingClientRect();
    const style=getComputedStyle(panel);
    return {x,y,width,blockSize,color:style.color,background:style.backgroundColor,radius:style.borderRadius,
      topLayer:panel.matches(':popover-open'),viewport:innerWidth,scroll:document.documentElement.scrollWidth};
  },{reference,view,height,state});
}

async function visual(original:Page,candidate:Page,output:string,engine:string,theme:string){
  const receipts=[];
  for(const view of views)receipts.push(await isolatedTransientState(original,candidate,async(reference,installed)=>{
    const expected=await arrange(reference,true,view),actual=await arrange(installed,false,view);
    const frames=await transientFrames(reference,installed,output,'toast',engine,theme,view.id,{expected,actual});
    assert.deepEqual(actual,expected);
    assert.equal(actual.scroll,actual.viewport);
    if(view.inline&&view.narrow)assert.equal(actual.width,actual.viewport);
    return {engine,theme,state:view.id,expected,actual,...frames};
  }));
  return receipts;
}

async function behavior(page:Page){
  await arrange(page,false,{id:'recovery',inline:true});
  const toast=page.locator('vyp-ha-toast');
  await toast.evaluate(async host=>{
    const instance=host as HaToast;
    instance.state={...instance.state!,message:'Refresh failed',tone:'alert',actionLabel:'Retry update',dismissLabel:'Dismiss update'};
    host.setAttribute('data-retry','0');
    instance.addEventListener('ha-toast-request',event=>{
      if(event.detail.reason==='action'){
        const count=Number(host.getAttribute('data-retry'))+1;
        host.setAttribute('data-retry',String(count));
        if(count===1){event.preventDefault();return;}
        instance.state={...instance.state!,tone:'status',message:'Refresh complete',actionLabel:''};
      }else instance.state={...instance.state!,open:false};
    });
    await instance.updateComplete;
  });
  const retry=toast.getByRole('button',{name:'Retry update'});
  await retry.press('Enter');
  await toast.getByRole('alert').getByText('Refresh failed',{exact:true}).waitFor();
  await retry.press('Enter');
  await toast.getByRole('status').getByText('Refresh complete',{exact:true}).waitFor();
  await toast.getByRole('button',{name:'Dismiss update'}).press('Space');
  await toast.locator('[part=toast]').waitFor({state:'hidden'});
  assert.equal(await toast.getAttribute('data-retry'),'2');
  return {liveAlertAndStatus:true,recoveryVetoRetainsAction:true,keyboardRecoveryAndDismissal:true};
}

export function qualifyPackedToast(root:string){
  return qualifyPackedTransient(root,'toast',(root,consumer,browser)=>
    exerciseInstalledTransient(root,consumer,browser,'toast',visual,behavior));
}
