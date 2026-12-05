import {afterEach,expect,test} from 'vitest';
import {page,userEvent} from 'vitest/browser';
import {DialogInputError,dialogState} from '../../packages/core/src/dialog-contracts.js';
import {registerDialog,type DialogRequestEvent,type HaDialog} from '../../packages/core/src/components/dialog.js';

const action=(host:HaDialog,name:string)=>page.elementLocator(host).getByRole('button',{name,exact:true});
const surface=(host:HaDialog)=>host.shadowRoot!.querySelector('dialog')!;
async function mount(patch:Record<string,unknown>={},content?:HTMLElement){
 registerDialog();const opener=document.createElement('button'),host=document.createElement('vyp-ha-dialog');
 opener.textContent='Open task dialog';opener.addEventListener('click',()=>{host.open=true;});host.state=dialogState({title:'Delete task?',description:'Remove the reminder?',confirmLabel:'Delete',confirmTone:'danger',...patch});
 if(content)host.append(content);const seen:DialogRequestEvent[]=[];host.addEventListener('ha-dialog-request',event=>{if(event.target===host)seen.push(event);});
 document.body.append(opener,host);await host.updateComplete;return{opener,host,seen};
}
afterEach(()=>document.body.replaceChildren());

test('a real modal is named, opens silently, and returns focus after accepted confirmation',async()=>{
 const {host,opener,seen}=await mount();const modal=page.elementLocator(host).getByRole('dialog',{name:'Delete task?',exact:true});
 await expect.element(modal).not.toBeInTheDocument();expect(surface(host).open).toBe(false);await page.elementLocator(opener).click();await expect.element(modal).toBeVisible();
 expect(surface(host).matches(':modal')).toBe(true);await expect.element(modal).toHaveAccessibleDescription('Remove the reminder?');expect(seen).toHaveLength(0);
 host.addEventListener('ha-dialog-request',event=>{if(!event.defaultPrevented)host.open=false;});
 await action(host,'Delete').click();await expect.element(modal).not.toBeInTheDocument();expect(surface(host).open).toBe(false);expect(document.activeElement).toBe(opener);
 expect(seen.map(event=>event.detail)).toEqual([{action:'confirm'}]);expect(seen[0].cancelable&&seen[0].bubbles&&seen[0].composed&&Object.isFrozen(seen[0].detail)).toBe(true);
});

test('an adaptive modal becomes a bottom sheet while preserving the open draft and focus',async()=>{
 await page.viewport(1200,900);
 try{
  const content=document.createElement('div'),input=document.createElement('input');
  input.autofocus=true;input.setAttribute('aria-label','Draft');
  content.style.minHeight='900px';content.append(input);
  const {host,opener,seen}=await mount({presentation:'adaptive'},content);
  host.style.setProperty('--wa-shadow-l','0 0 2px rgb(1 2 3)');
  host.style.setProperty('--ha-box-shadow-l','0 0 4px rgb(4 5 6)');
  host.style.setProperty('--ha-dialog-surface-backdrop-filter','brightness(0.9)');
  host.style.setProperty('--ha-bottom-sheet-surface-background','rgb(20 30 40)');
  host.style.setProperty('--ha-bottom-sheet-surface-backdrop-filter','blur(2px)');
  host.style.setProperty('--safe-area-inset-bottom','12px');
  await page.elementLocator(opener).click();
  const dialog=surface(host);
  expect(dialog.getBoundingClientRect().width).toBe(580);
  expect(getComputedStyle(dialog).borderBottomLeftRadius).toBe('24px');
  expect(getComputedStyle(dialog).boxShadow).toBe('rgb(4, 5, 6) 0px 0px 4px 0px');
  expect(getComputedStyle(dialog).backdropFilter).toBe('brightness(0.9)');
  await page.elementLocator(input).fill('Retained draft');
  await page.viewport(768,720);
  await expect.poll(()=>dialog.hasAttribute('data-sheet')).toBe(true);
  const sheet=dialog.getBoundingClientRect();
  expect(sheet.width).toBe(innerWidth);
  expect(sheet.bottom).toBe(innerHeight);
  const face=dialog.querySelector<HTMLElement>('.surface')!;
  expect(face.getBoundingClientRect().toJSON()).toEqual(sheet.toJSON());
  expect(getComputedStyle(dialog).borderTopLeftRadius).toBe('0px');
  expect(getComputedStyle(dialog).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(dialog).backdropFilter).toBe('none');
  expect(getComputedStyle(face).borderTopLeftRadius).toBe('20px');
  expect(getComputedStyle(face).borderBottomLeftRadius).toBe('0px');
  expect(getComputedStyle(face).backgroundColor).toBe('rgb(20, 30, 40)');
  expect(getComputedStyle(face).backdropFilter).toBe('blur(2px)');
  expect(getComputedStyle(face).paddingBottom).toBe('12px');
  host.style.removeProperty('--ha-bottom-sheet-surface-backdrop-filter');
  expect(getComputedStyle(face).backdropFilter).toBe('brightness(0.9)');
  expect(getComputedStyle(dialog).boxShadow).toBe('rgb(4, 5, 6) 0px 0px 4px 0px');
  host.style.setProperty('--dialog-box-shadow','none');
  expect(getComputedStyle(dialog).boxShadow).toBe('none');
  host.style.removeProperty('--dialog-box-shadow');
  const body=dialog.querySelector('[part=body]')!;
  expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  expect(dialog.matches(':modal')).toBe(true);
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe('Retained draft');
  host.state=dialogState({...host.state,title:'Edit the task?'});
  await host.updateComplete;
  expect(dialog.hasAttribute('data-sheet')).toBe(true);
  expect(document.activeElement).toBe(input);

  await page.viewport(1000,460);
  expect(dialog.getBoundingClientRect().bottom).toBe(innerHeight);
  expect(dialog.getBoundingClientRect().width).toBe(innerWidth);
  host.state=dialogState({...host.state,presentation:'dialog'});
  await host.updateComplete;
  expect(dialog.hasAttribute('data-sheet')).toBe(false);
  expect(getComputedStyle(dialog).boxShadow).toBe('rgb(1, 2, 3) 0px 0px 2px 0px');
  host.state=dialogState({...host.state,presentation:'adaptive'});
  await host.updateComplete;
  expect(dialog.hasAttribute('data-sheet')).toBe(true);
  host.addEventListener('ha-dialog-request',()=>{host.open=false;});
  await userEvent.keyboard('{Escape}');
  expect(seen.map(event=>event.detail.action)).toEqual(['escape']);
  expect(document.activeElement).toBe(opener);
 }finally{await page.viewport(1200,900);}
});

test('a locked adaptive modal keeps its opening mode until it is reopened',async()=>{
 await page.viewport(1200,840);
 try{
  const input=document.createElement('input');
  input.autofocus=true;
  input.setAttribute('aria-label','Draft');
  const {host,opener}=await mount({presentation:'adaptive',allowModeChange:false},input);
  const dialog=surface(host);
  host.addEventListener('ha-dialog-request',()=>{host.open=false;});

  await page.elementLocator(opener).click();
  await page.elementLocator(input).fill('Retained draft');
  await page.viewport(390,840);
  await expect.poll(()=>dialog.getBoundingClientRect().height).toBe(840);
  expect(dialog.hasAttribute('data-sheet')).toBe(false);
  expect(document.activeElement).toBe(input);
  host.state=dialogState({...host.state,title:'Draft settings'});
  await host.updateComplete;
  expect(dialog.hasAttribute('data-sheet')).toBe(false);
  expect(input.value).toBe('Retained draft');

  await action(host,'Cancel').click();
  expect(document.activeElement).toBe(opener);
  await page.elementLocator(opener).click();
  expect(dialog.hasAttribute('data-sheet')).toBe(true);
  await page.viewport(1200,840);
  await expect.poll(()=>dialog.getBoundingClientRect().width).toBe(1200);
  expect(dialog.hasAttribute('data-sheet')).toBe(true);
  expect(dialog.getBoundingClientRect().bottom).toBe(innerHeight);
  host.state=dialogState({...host.state,allowModeChange:true});
  await host.updateComplete;
  expect(dialog.hasAttribute('data-sheet')).toBe(false);
  expect(dialog.getBoundingClientRect().width).toBe(580);
  expect(document.activeElement).toBe(input);
 }finally{await page.viewport(1200,900);}
});

test('a sheet swipe proposes controlled cancel and respects protected content and dirty drafts',async()=>{
 await page.viewport(360,740);
 try{
  const content=document.createElement('div'),input=document.createElement('input');
  const scroller=document.createElement('div'),longBlock=document.createElement('div');
  scroller.style.cssText='height:60px;overflow:auto';longBlock.style.height='300px';scroller.append(longBlock);
  content.style.minHeight='900px';content.append(input,scroller);
  const {host,opener,seen}=await mount({presentation:'adaptive'},content);
  const dialog=surface(host),header=dialog.querySelector<HTMLElement>('header')!,grip=dialog.querySelector<HTMLElement>('.sheet-handle')!;
  const body=dialog.querySelector<HTMLElement>('[part=body]')!;
  const touch=(target:HTMLElement,type:string,y:number,timeStamp?:number,identifier=1)=>{
   const point=new Touch({identifier,target,clientX:180,clientY:y});
   const event=new TouchEvent(type,{bubbles:true,composed:true,cancelable:true,touches:type==='touchend'?[]:[point],changedTouches:[point]});
   if(timeStamp!==undefined)Object.defineProperty(event,'timeStamp',{value:timeStamp});
   target.dispatchEvent(event);return event;
  };
  const drag=(target:HTMLElement)=>{
   const top=Math.floor(dialog.getBoundingClientRect().top);
   touch(target,'touchstart',top+8);
   return touch(target,'touchmove',top+160);
  };
  expect(drag(header).defaultPrevented).toBe(false);
  await page.elementLocator(opener).click();
  expect(grip.getAttribute('aria-hidden')).toBe('true');
  expect(grip.getBoundingClientRect().width).toBe(40);
  expect(grip.getBoundingClientRect().top-dialog.getBoundingClientRect().top).toBe(6);
  expect(getComputedStyle(header).touchAction).toBe('pan-x pinch-zoom');
  expect(drag(dialog).defaultPrevented).toBe(false);
  expect(drag(input).defaultPrevented).toBe(false);
  scroller.scrollTop=40;
  expect(drag(longBlock).defaultPrevented).toBe(false);
  body.scrollTop=80;
  expect(drag(content).defaultPrevented).toBe(false);
  body.scrollTop=0;
  expect(drag(header).defaultPrevented).toBe(true);
  expect(dialog.hasAttribute('data-dragging')).toBe(true);
  host.state=dialogState({...host.state,guardDismiss:true});
  touch(header,'touchend',200);
  expect(seen).toHaveLength(0);
  await host.updateComplete;
  expect(getComputedStyle(grip).display).toBe('none');
  expect(getComputedStyle(header).touchAction).toBe('auto');
  expect(drag(header).defaultPrevented).toBe(false);
  host.state=dialogState({...host.state,guardDismiss:false});
  await host.updateComplete;
  expect(drag(content).defaultPrevented).toBe(true);
  touch(content,'touchcancel',200);
  expect(dialog.hasAttribute('data-dragging')).toBe(false);
  expect(seen).toHaveLength(0);
  const veto=(event:DialogRequestEvent)=>event.preventDefault();
  host.addEventListener('ha-dialog-request',veto,{once:true});
  expect(drag(header).defaultPrevented).toBe(true);
  touch(header,'touchend',0,undefined,2);
  expect(seen.map(event=>event.detail.action)).toEqual(['cancel']);
  expect(seen[0].defaultPrevented).toBe(true);
  expect(dialog.open).toBe(true);
  expect(dialog.hasAttribute('data-dragging')).toBe(false);
  host.addEventListener('ha-dialog-request',()=>{host.open=false;},{once:true});
  const start=Math.floor(dialog.getBoundingClientRect().top)+8;
  touch(header,'touchstart',start,1000);
  expect(touch(header,'touchmove',start+80,1300).defaultPrevented).toBe(true);
  touch(header,'touchend',start+Math.floor(dialog.offsetHeight/2)+12,1600);
  await host.updateComplete;
  expect(seen.map(event=>event.detail.action)).toEqual(['cancel','cancel']);
  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(opener);
 }finally{await page.viewport(1200,900);}
});

test('a shrinking visual viewport keeps adaptive actions visible and preserves the draft',async()=>{
 await page.viewport(390,699);
 const viewport=window.visualViewport!;
 try{
  const content=document.createElement('div'),input=document.createElement('input');
  input.autofocus=true;content.style.minHeight='900px';content.append(input);
  const {host,opener,seen}=await mount({presentation:'adaptive'},content);
  await page.elementLocator(opener).click();
  const dialog=surface(host),footer=dialog.querySelector('[part=footer]')!;
  await page.elementLocator(input).fill('Retained draft');
  expect(dialog.getBoundingClientRect().bottom).toBe(699);

  Object.defineProperty(viewport,'height',{configurable:true,value:369});
  viewport.dispatchEvent(new Event('resize'));
  expect(dialog.getBoundingClientRect().height).toBe(369);
  expect(footer.getBoundingClientRect().bottom).toBe(369);
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe('Retained draft');

  Object.defineProperty(viewport,'scale',{configurable:true,value:1.2});
  viewport.dispatchEvent(new Event('resize'));
  expect(dialog.getBoundingClientRect().bottom).toBe(699);
  Reflect.deleteProperty(viewport,'scale');
  viewport.dispatchEvent(new Event('resize'));
  expect(footer.getBoundingClientRect().bottom).toBe(369);

  host.addEventListener('ha-dialog-request',()=>{host.open=false;});
  await action(host,'Delete').click();
  await host.updateComplete;
  expect(seen.map(event=>event.detail.action)).toEqual(['confirm']);
  expect(document.activeElement).toBe(opener);
  viewport.dispatchEvent(new Event('resize'));
  expect(dialog.style.getPropertyValue('--_dialog-viewport-height')).toBe('');
  expect(dialog.style.getPropertyValue('--_dialog-viewport-bottom')).toBe('');
 }finally{
  Reflect.deleteProperty(viewport,'height');Reflect.deleteProperty(viewport,'scale');
  await page.viewport(1200,900);
 }
});

test('a same-origin frame fits its sheet inside the parent keyboard area',async()=>{
 await page.viewport(390,699);
 const viewport=window.visualViewport!;
 const frame=document.createElement('iframe');
 frame.style.cssText='position:absolute;inset:40px 0 auto;box-sizing:border-box;width:390px;height:659px;border:0;border-top:2px solid;padding-top:12px';
 const root=new URL('../../',import.meta.url);
 const renderer=new URL('packages/core/src/components/dialog.ts',root);
 const contracts=new URL('packages/core/src/dialog-contracts.ts',root);
 frame.srcdoc=`<!doctype html><html><body style="margin:0">
  <vyp-ha-dialog><div style="min-height:900px"><input autofocus aria-label="Draft"></div></vyp-ha-dialog>
  <script type="module">
   import {registerDialog} from ${JSON.stringify(renderer.href)};
   import {dialogState} from ${JSON.stringify(contracts.href)};
   registerDialog();
   const host=document.querySelector('vyp-ha-dialog');
   host.state=dialogState({title:'Frame dialog',presentation:'adaptive',confirmLabel:'Update'});
   host.open=true;
   await host.updateComplete;
   document.documentElement.dataset.ready='true';
  </script></body></html>`;
 document.body.append(frame);
 try{
  await expect.poll(()=>frame.contentDocument?.documentElement.dataset.ready).toBe('true');
  const child=frame.contentDocument!;
  const host=child.querySelector<HaDialog>('vyp-ha-dialog')!,input=child.querySelector('input')!;
  const dialog=surface(host),footer=dialog.querySelector('[part=footer]')!;
  const bounds=()=>{const {top,bottom}=dialog.getBoundingClientRect();return [top,bottom];};
  expect(dialog.hasAttribute('data-sheet')).toBe(true);
  expect(footer.getBoundingClientRect().bottom).toBe(frame.contentWindow!.innerHeight);
  input.value='Frame draft';

  // Companion reports this scale at default zoom on a fractional-density Android display.
  const companionScale=0.9981516003608704;
  Object.defineProperty(viewport,'scale',{configurable:true,value:companionScale});
  Object.defineProperty(viewport,'height',{configurable:true,value:369});
  viewport.dispatchEvent(new Event('resize'));
  expect(bounds()).toEqual([0,315]);
  expect(footer.getBoundingClientRect().bottom).toBe(315);
  frame.style.top='-42px';
  viewport.dispatchEvent(new Event('scroll'));
  expect(bounds()).toEqual([28,397]);
  expect(child.activeElement).toBe(input);
  expect(input.value).toBe('Frame draft');

  Object.defineProperty(viewport,'scale',{configurable:true,value:1.2});
  viewport.dispatchEvent(new Event('resize'));
  expect(footer.getBoundingClientRect().bottom).toBe(frame.contentWindow!.innerHeight);
  Object.defineProperty(viewport,'scale',{configurable:true,value:companionScale});
  viewport.dispatchEvent(new Event('resize'));
  expect(bounds()).toEqual([28,397]);

  frame.style.paddingTop='0';
  viewport.dispatchEvent(new Event('resize'));
  expect(bounds()).toEqual([40,409]);
  frame.style.transform='scaleY(0)';
  viewport.dispatchEvent(new Event('resize'));
  expect(footer.getBoundingClientRect().bottom).toBe(frame.contentWindow!.innerHeight);

  frame.style.transform='';
  const view=frame.contentWindow!;
  // Browsers without ancestorOrigins still expose their same-origin frame element.
  Object.defineProperty(child,'defaultView',{configurable:true,value:{
   visualViewport:view.visualViewport,innerHeight:view.innerHeight,location:{},frameElement:frame,
  }});
  try{
   viewport.dispatchEvent(new Event('resize'));
   expect(bounds()).toEqual([40,409]);
  }finally{
   Reflect.deleteProperty(child,'defaultView');
  }

  const ancestors=view.location.ancestorOrigins;
  for(const origin of ['https://separate-origin.invalid','null']){
   Object.defineProperty(ancestors,'item',{configurable:true,value:()=>origin});
   viewport.dispatchEvent(new Event('resize'));
   expect(footer.getBoundingClientRect().bottom).toBe(view.innerHeight);
  }
  Reflect.deleteProperty(ancestors,'item');
  Object.defineProperty(view,'frameElement',{configurable:true,get(){throw new DOMException('Cross-origin frame','SecurityError');}});
  viewport.dispatchEvent(new Event('resize'));
  expect(footer.getBoundingClientRect().bottom).toBe(view.innerHeight);

  host.remove();
  viewport.dispatchEvent(new Event('resize'));
  expect(dialog.style.getPropertyValue('--_dialog-viewport-height')).toBe('');
  expect(dialog.style.getPropertyValue('--_dialog-viewport-bottom')).toBe('');
 }finally{
  Reflect.deleteProperty(viewport,'height');Reflect.deleteProperty(viewport,'scale');
  frame.remove();
  await page.viewport(1200,900);
 }
});

test('Escape, cancel and close emit distinct requests while an unacknowledged modal stays open',async()=>{
 const {host,opener,seen}=await mount();await page.elementLocator(opener).click();
 host.addEventListener('ha-dialog-request',event=>event.preventDefault());
 await userEvent.keyboard('{Escape}');await action(host,'Cancel').click();await action(host,'Close').click();
 expect(seen.map(event=>event.detail.action)).toEqual(['escape','cancel','close']);expect(seen.every(event=>event.defaultPrevented)).toBe(true);
 expect(host.open&&surface(host).open).toBe(true);host.open=false;await host.updateComplete;expect(surface(host).open).toBe(false);
 expect(seen).toHaveLength(3);
});

test('alert modal preserves application autofocus and removes native inertness on disconnect',async()=>{
 const input=document.createElement('input');input.autofocus=true;input.setAttribute('aria-label','Reason');
 const {host,opener,seen}=await mount({kind:'alert'},input);await page.elementLocator(opener).click();
 await expect.element(page.elementLocator(host).getByRole('alertdialog',{name:'Delete task?',exact:true})).toBeVisible();
 expect(document.activeElement).toBe(input);expect(surface(host).matches(':modal')).toBe(true);
 host.remove();expect(surface(host).matches(':modal')).toBe(false);expect(document.activeElement).toBe(opener);expect(seen).toHaveLength(0);
});

test('projected autofocus is restored when the browser focuses an internal button first',async()=>{
 const content=document.createElement('div'),disabled=document.createElement('input'),target=document.createElement('input');
 disabled.autofocus=true;disabled.disabled=true;target.autofocus=true;target.setAttribute('aria-label','Preferred control');content.append(disabled,target);
 const {host,opener}=await mount({},content),modal=surface(host);
 modal.showModal=()=>{HTMLDialogElement.prototype.showModal.call(modal);host.shadowRoot!.querySelector('vyp-ha-button')!.focus();};
 await page.elementLocator(opener).click();expect(document.activeElement).toBe(target);expect(disabled.matches(':focus')).toBe(false);
});

test('surface autofocus leaves text entry to the user and restores the opener',async()=>{
 const input=document.createElement('input');
 input.autofocus=true;input.setAttribute('aria-label','Name');
 const {host,opener}=await mount({initialFocus:'surface'},input);
 const dialog=surface(host);
 await page.elementLocator(opener).click();
 expect(dialog.matches(':focus')).toBe(true);
 expect(input.matches(':focus')).toBe(false);
 await userEvent.keyboard('{Tab}');
 const closeButton=host.shadowRoot!.querySelector('[part=close]')!.shadowRoot!.querySelector('button')!;
 expect(closeButton.matches(':focus')).toBe(true);
 await page.elementLocator(input).fill('Edited');
 host.state=dialogState({...host.state,title:'Updated title'});
 await host.updateComplete;
 expect(input.matches(':focus')).toBe(true);
 host.open=false;
 await host.updateComplete;
 expect(document.activeElement).toBe(opener);
});

test('an application focus observer can immediately withdraw a pending open',async()=>{
 const input=document.createElement('input');input.autofocus=true;
 const {host,opener,seen}=await mount({},input);
 input.addEventListener('focus',()=>{host.open=false;},{once:true});
 await page.elementLocator(opener).click();await expect.poll(()=>surface(host).open).toBe(false);
 expect(host.open).toBe(false);expect(document.activeElement).toBe(opener);expect(seen).toHaveLength(0);
});

test('busy and disabled confirmation cannot propose a command; a replacement footer owns its actions',async()=>{
 const {host,opener,seen}=await mount({pending:true,pendingLabel:'Deleting task…'});await page.elementLocator(opener).click();
 await expect.element(action(host,'Delete')).toHaveAttribute('aria-busy','true');await expect.element(page.elementLocator(host).getByRole('status')).toHaveTextContent('Deleting task…');
 host.shadowRoot!.querySelector<HTMLElement>('[data-action=confirm]')!.click();expect(seen).toHaveLength(0);
 host.state=dialogState({...host.state,pending:false,confirmDisabled:true});await host.updateComplete;await expect.element(action(host,'Delete')).toBeDisabled();
 const custom=document.createElement('button');custom.textContent='Review task';custom.slot='footer';host.append(custom);
 await expect.element(action(host,'Review task')).toBeVisible();await expect.element(action(host,'Delete')).not.toBeInTheDocument();
 custom.remove();await expect.element(action(host,'Cancel')).toBeVisible();expect(seen).toHaveLength(0);
});

test('a guarded alert keeps Escape and native close from proposing dismissal',async()=>{
 const {host,opener,seen}=await mount({guardDismiss:true});await page.elementLocator(opener).click();
 await userEvent.keyboard('{Escape}');expect(surface(host).open).toBe(true);
 surface(host).close();await expect.poll(()=>surface(host).matches(':modal')).toBe(true);
 expect(seen).toHaveLength(0);await action(host,'Cancel').click();expect(seen.map(event=>event.detail.action)).toEqual(['cancel']);
});

test('a native close is reconciled if the application does not accept the request',async()=>{
 const {host,opener,seen}=await mount();await page.elementLocator(opener).click();
 surface(host).close();await expect.poll(()=>seen.length).toBe(1);expect(seen[0].detail.action).toBe('native');await expect.poll(()=>surface(host).matches(':modal')).toBe(true);
 host.addEventListener('ha-dialog-request',()=>{host.open=false;});surface(host).close();await expect.poll(()=>seen.length).toBe(2);await expect.poll(()=>host.open).toBe(false);expect(surface(host).open).toBe(false);
});

test('markup-looking copy remains inert and invalid property writes preserve the accepted configuration',async()=>{
 const title='<img src=x onerror=alert(1)>',{host,opener,seen}=await mount({title,description:''});
 expect(()=>{host.open='true' as unknown as boolean;}).toThrow(DialogInputError);
 expect(()=>{host.state={...host.state,width:'invalid'} as unknown as HaDialog['state'];}).toThrow(DialogInputError);
 await page.elementLocator(opener).click();await expect.element(page.elementLocator(host).getByRole('dialog',{name:title,exact:true})).toBeVisible();
 expect(host.shadowRoot!.querySelector('img')).toBeNull();expect(surface(host).getAttribute('aria-describedby')).toBeNull();expect(seen).toHaveLength(0);
});

test('scrim dismissal requires a primary pointer to begin and end outside the surface',async()=>{
 const {host,opener,seen}=await mount();await page.elementLocator(opener).click();const modal=surface(host),{left,top}=modal.getBoundingClientRect();
 const down=(x:number,y:number,patch:PointerEventInit={})=>modal.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true,button:0,clientX:x,clientY:y,...patch}));
 const click=(x:number,y:number)=>modal.dispatchEvent(new MouseEvent('click',{clientX:x,clientY:y}));
 const inside=[left+2,top+2] as const,outside=[left-2,top+2] as const;
 down(...inside);click(...outside);down(...outside);click(...inside);down(...outside,{isPrimary:false});click(...outside);down(...outside,{button:1});click(...outside);
 down(...outside);modal.dispatchEvent(new PointerEvent('pointercancel'));click(...outside);expect(seen).toHaveLength(0);
 down(...outside);click(...outside);expect(seen.map(event=>event.detail.action)).toEqual(['scrim']);expect(modal.open).toBe(true);
 host.state=dialogState({...host.state,guardDismiss:true});await host.updateComplete;down(...outside);click(...outside);expect(seen).toHaveLength(1);
});

test('reconnect renders fresh actions and a closed host stays closed after a queued native event',async()=>{
 const {host,opener,seen}=await mount();await page.elementLocator(opener).click();
 host.remove();document.body.append(host);await host.updateComplete;expect(surface(host).matches(':modal')).toBe(true);
 host.open=false;await host.updateComplete;await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
 expect(seen).toHaveLength(0);expect(surface(host).open).toBe(false);expect(document.activeElement).toBe(opener);
});

test('a detached state update and retired button events cannot request changes',async()=>{
 const {host,opener,seen}=await mount();await page.elementLocator(opener).click();
 const button=host.shadowRoot!.querySelector<HTMLElement>('[data-action=confirm]')!;
 const request=()=>new CustomEvent('ha-press-request',{detail:{type:'button'},bubbles:true,cancelable:true});
 const rejected=request();rejected.preventDefault();button.dispatchEvent(rejected);
 button.querySelector('button')!.dispatchEvent(request());expect(seen).toHaveLength(0);
 host.state=dialogState({...host.state,pending:true});button.dispatchEvent(request());await host.updateComplete;button.dispatchEvent(request());expect(seen).toHaveLength(0);
 host.open=false;await host.updateComplete;button.dispatchEvent(request());expect(seen).toHaveLength(0);
 host.remove();host.open=true;await host.updateComplete;expect(surface(host).open).toBe(false);
 document.body.append(host);await host.updateComplete;expect(surface(host).matches(':modal')).toBe(true);
});

test('omitting both optional actions hides the footer until an application projects one',async()=>{
 const {host,opener}=await mount({cancelLabel:'',confirmLabel:'',subtitle:'Household settings'});await page.elementLocator(opener).click();
 expect(host.shadowRoot!.querySelector('footer')!.hidden).toBe(true);
 await expect.element(page.elementLocator(host).getByText('Household settings',{exact:true})).toBeVisible();
 const first=document.createElement('button');first.slot='footer';first.textContent='First review';host.append(first);
 await expect.element(action(host,'First review')).toBeVisible();
 const second=document.createElement('button');second.slot='footer';second.textContent='Second review';host.append(second);
 await expect.element(action(host,'Second review')).toBeVisible();
 first.remove();second.remove();await expect.poll(()=>host.shadowRoot!.querySelector('footer')!.hidden).toBe(true);
});

test('dialog registration is repeatable and rejects a conflicting cohort',()=>{
 registerDialog();registerDialog(customElements);
 class ForeignDialog extends HTMLElement{}
 const conflict={get:()=>ForeignDialog} as unknown as CustomElementRegistry;
 expect(()=>registerDialog(conflict)).toThrow(/registration conflict/u);
});

test('scrollable content keeps its header and actions visible and updates both edge cues',async()=>{
 const content=document.createElement('div'),{host,opener}=await mount({},content);
 host.style.setProperty('--ha-dialog-max-height','300px');host.style.setProperty('--vyp-ha-motion-duration','0ms');
 await page.elementLocator(opener).click();
 const body=host.shadowRoot!.querySelector<HTMLElement>('[part=body]')!,header=host.shadowRoot!.querySelector<HTMLElement>('[part=header]')!,footer=host.shadowRoot!.querySelector<HTMLElement>('[part=footer]')!;
 const opacity=(edge:string)=>getComputedStyle(host.shadowRoot!.querySelector('.fade-'+edge)!).opacity;
 expect(body.scrollHeight).toBe(body.clientHeight);expect(opacity('top')).toBe('0');expect(opacity('bottom')).toBe('0');
 for(let index=0;index<24;index++){const line=document.createElement('p');line.textContent='Reminder '+(index+1);content.append(line);}
 await expect.poll(()=>opacity('bottom')).toBe('1');expect(opacity('top')).toBe('0');
 const foot=footer.getBoundingClientRect().bottom;body.scrollTop=60;await expect.poll(()=>opacity('top')).toBe('1');expect(opacity('bottom')).toBe('1');
 expect(getComputedStyle(header).borderBottomWidth).toBe('1px');expect(footer.getBoundingClientRect().bottom).toBe(foot);
 body.scrollTop=body.scrollHeight;await expect.poll(()=>opacity('bottom')).toBe('0');expect(opacity('top')).toBe('1');
 content.replaceChildren();await expect.poll(()=>opacity('top')).toBe('0');expect(opacity('bottom')).toBe('0');
 host.open=false;await host.updateComplete;expect(surface(host).open).toBe(false);
 body.dispatchEvent(new Event('scroll'));expect(opacity('top')).toBe('0');expect(opacity('bottom')).toBe('0');
});
