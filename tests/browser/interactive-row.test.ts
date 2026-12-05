import axe from 'axe-core';
import '@vypdev/ha-ui/theme.css';
import '@vypdev/ha-ui/fonts.css';
import {afterEach,expect,test,vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {interactiveRowState,RowListInputError} from '../../packages/core/src/interactive-row-contracts.js';
import {HaInteractiveRow,registerInteractiveRow,type RowPressEvent} from '../../packages/core/src/components/interactive-row.js';
const state=(patch:Record<string,unknown>={})=>interactiveRowState({id:'general',label:'General',description:'Configure this application',...patch});
async function settled(row:HaInteractiveRow){while(!await row.updateComplete){/* wait for a projection update */}}
async function mount(patch:Record<string,unknown>={}){registerInteractiveRow();const row=document.createElement('vyp-ha-interactive-row');row.state=state(patch);document.body.append(row);await settled(row);return row;}
afterEach(()=>document.body.replaceChildren());

test('empty construction and repeated registration preserve the canonical constructor and safe no-op focus',async()=>{
 registerInteractiveRow();const row=new HaInteractiveRow();row.focus();row.blur();row.click();expect(row.state).toBe(undefined);expect(row.focusTarget).toBe(null);expect(row.tabStop).toBe(true);expect(registerInteractiveRow()).toBe(HaInteractiveRow);expect(()=>registerInteractiveRow({get:()=>HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
 document.body.append(row);await settled(row);expect(row.shadowRoot!.childElementCount).toBe(0);expect(()=>{row.tabStop='false' as unknown as boolean;}).toThrow(RowListInputError);
});
test('one actual native button exposes literal label/description and singular Enter/Space intents',async()=>{
 const row=await mount({label:'General <b>literal</b>',description:'Help <script>literal</script>'});const native=row.focusTarget!;expect(native.tagName).toBe('BUTTON');expect(native.getAttribute('type')).toBe('button');expect(native.getAttribute('aria-label')).toBe(null);await expect.element(native).toHaveAccessibleName('General <b>literal</b>');await expect.element(native).toHaveAccessibleDescription('Help <script>literal</script>');expect(native.getAttribute('aria-describedby')).toBe('description');expect(row.shadowRoot!.querySelector('b,script')).toBe(null);
 const seen:RowPressEvent[]=[];row.addEventListener('ha-row-request',event=>seen.push(event));row.focus();await userEvent.keyboard('{Enter}');await userEvent.keyboard(' ');expect(seen).toHaveLength(2);expect(seen[0].detail).toEqual({id:'general',kind:'action'});expect(Object.isFrozen(seen[0].detail)).toBe(true);expect(seen[0].cancelable&&seen[0].bubbles&&seen[0].composed).toBe(true);row.blur();expect(native.matches(':focus')).toBe(false);
});
test('controlled pressed state changes only when the app supplies it and rows never submit their form',async()=>{
 const row=await mount({pressed:false}),form=document.createElement('form'),submit=vi.fn();form.addEventListener('submit',event=>{event.preventDefault();submit();});document.body.append(form);form.append(row);await settled(row);
 row.click();expect(row.state!.pressed).toBe(false);expect(row.focusTarget!.getAttribute('aria-pressed')).toBe('false');row.state=state({pressed:true});await settled(row);expect(row.focusTarget!.getAttribute('aria-pressed')).toBe('true');expect(submit).not.toHaveBeenCalled();row.state=state();await settled(row);expect(row.focusTarget!.hasAttribute('aria-pressed')).toBe(false);
});
test('native links retain modified defaults and canceled requests block navigation',async()=>{
 const row=await mount({href:'#general',current:true}),seen=vi.fn();row.addEventListener('ha-row-request',event=>{event.preventDefault();seen(event.detail);});expect(row.focusTarget!.tagName).toBe('A');expect(row.focusTarget!.getAttribute('aria-current')).toBe('page');
 const native=row.focusTarget!,plain=new MouseEvent('click',{button:0,cancelable:true,bubbles:true});native.dispatchEvent(plain);expect(plain.defaultPrevented).toBe(true);expect(seen).toHaveBeenCalledOnce();expect(seen).toHaveBeenCalledWith({id:'general',kind:'navigation'});
 for(const patch of [{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{button:1}]){let allowed=false;native.addEventListener('click',event=>{allowed=!event.defaultPrevented;event.preventDefault();},{once:true});native.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,...patch}));expect(allowed).toBe(true);}expect(seen).toHaveBeenCalledOnce();
 row.state=state({href:'#general',current:false});await settled(row);expect(row.focusTarget!.hasAttribute('aria-current')).toBe(false);
});
test('disabled and stale or detached native controls cannot issue requests',async()=>{
 const row=await mount(),seen=vi.fn();row.addEventListener('ha-row-request',seen);const former=row.focusTarget!;row.state=state({href:'#new'});const pending=new MouseEvent('click',{bubbles:true,cancelable:true});former.dispatchEvent(pending);expect(pending.defaultPrevented).toBe(true);await settled(row);former.click();expect(seen).not.toHaveBeenCalled();
 row.state=state({href:'#new',disabled:true});expect(row.focusTarget!.hasAttribute('href')).toBe(false);await settled(row);row.focusTarget!.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));expect(row.focusTarget!.tabIndex).toBe(-1);expect(row.focusTarget!.getAttribute('aria-disabled')).toBe('true');expect(row.focusTarget!.getAttribute('role')).toBe('link');
 row.state=state({disabled:true});await settled(row);expect((row.focusTarget as HTMLButtonElement).disabled).toBe(true);expect(getComputedStyle(row.shadowRoot!.querySelector('.ripple')!).display).toBe('none');row.click();row.remove();row.focusTarget!.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));expect(seen).not.toHaveBeenCalled();
 document.body.append(row);row.state=state();await settled(row);row.click();expect(seen).toHaveBeenCalledOnce();
});
test('invalid replacement preserves accepted state and external capture cancellation emits nothing',async()=>{
 const row=await mount(),accepted=row.state,seen=vi.fn();row.addEventListener('ha-row-request',seen);expect(()=>{row.state={} as typeof accepted&{};}).toThrow(RowListInputError);expect(row.state).toBe(accepted);
 row.addEventListener('click',event=>event.preventDefault(),{capture:true,once:true});row.click();expect(seen).not.toHaveBeenCalled();row.tabStop=false;row.tabStop=false;expect(row.focusTarget!.tabIndex).toBe(-1);row.tabStop=true;expect(row.focusTarget!.tabIndex).toBe(0);
});
test('secondary actions remain independent siblings; primary projections are inert and observed',async()=>{
 const row=await mount(),seen=vi.fn(),secondaryAction=vi.fn();row.addEventListener('ha-row-request',seen);
 const leading=document.createElement('span');leading.slot='leading';leading.textContent='+';const secondary=document.createElement('button');secondary.type='button';secondary.slot='secondary';secondary.textContent='More actions';secondary.addEventListener('click',secondaryAction);row.append(leading,secondary);await settled(row);await new Promise<void>(resolve=>queueMicrotask(resolve));await settled(row);
 const leadingPart=row.shadowRoot!.querySelector<HTMLElement>('.leading')!;expect(leadingPart.inert).toBe(true);expect(leadingPart.getAttribute('aria-hidden')).toBe('true');const slot=row.shadowRoot!.querySelector('slot[name=secondary]')!;expect(row.focusTarget!.contains(slot)).toBe(false);await userEvent.click(secondary);expect(secondaryAction).toHaveBeenCalledOnce();expect(seen).not.toHaveBeenCalled();
 leading.remove();secondary.remove();await new Promise<void>(resolve=>queueMicrotask(resolve));await settled(row);expect(row.shadowRoot!.querySelector('.leading')!.hasAttribute('hidden')).toBe(true);expect(row.shadowRoot!.querySelector('.secondary')!.hasAttribute('hidden')).toBe(true);
});
test('empty binding wrappers collapse while SVG fallback and later projected text preserve spacing',async()=>{
 const row=await mount({iconPath:'M12 2L22 22H2Z'}),wrapper=document.createElement('span');wrapper.dataset.vypHaRowProjection='';wrapper.slot='leading';wrapper.append(document.createComment('framework placeholder'));row.append(wrapper);await new Promise<void>(resolve=>queueMicrotask(resolve));await settled(row);expect(row.shadowRoot!.querySelector('svg path')!.getAttribute('d')).toBe('M12 2L22 22H2Z');
 wrapper.textContent='Custom icon';await new Promise<void>(resolve=>queueMicrotask(resolve));await settled(row);expect(row.shadowRoot!.querySelector('svg')).toBe(null);expect(row.shadowRoot!.querySelector('slot[name=leading]')!.hasAttribute('hidden')).toBe(false);
 wrapper.textContent='';await new Promise<void>(resolve=>queueMicrotask(resolve));await settled(row);expect(row.shadowRoot!.querySelector('svg')).not.toBe(null);
});
test('sidebar profile falls back to initials and decorates the existing link or command',async()=>{
 const decorations={sidebarCount:{text:'2',description:'2 waiting requests'},sidebarAvatar:{initials:'AXL',image:'https://example.test/portrait.png'}};
 const row=await mount(decorations),root=row.shadowRoot!,avatar=()=>root.querySelector('[part=sidebar-avatar]')!;
 expect(avatar().textContent).toBe('AXL');
 expect(avatar().getBoundingClientRect().width).toBe(32);
 expect(avatar().getBoundingClientRect().height).toBe(32);
 expect(getComputedStyle(avatar()).fontSize).toBe('12px');
 expect(avatar().querySelector('img')).toBeNull();
 await expect.element(row.focusTarget!).toHaveAccessibleName('General');
 await expect.element(row.focusTarget!).toHaveAccessibleDescription('Configure this application 2 waiting requests');
 const base=document.createElement('base');base.href='about:blank';document.head.append(base);
 try{
  row.state=state({...decorations,sidebarAvatar:{initials:'HA',image:'./portrait.png'}});await settled(row);
  expect(avatar().textContent).toBe('HA');expect(avatar().querySelector('img')).toBeNull();
 }finally{base.remove();}
 expect(getComputedStyle(avatar()).fontSize).toBe('14px');
 row.state=state({href:'#profile',sidebarAvatar:{initials:'HA',image:'/missing-avatar-a.png'}});await settled(row);
 const first=avatar().querySelector('img')!;
 const initials=()=>avatar().querySelector('bdi')!;
 const fallbackBackground=getComputedStyle(avatar()).backgroundColor;
 expect(first.hidden).toBe(true);
 expect(getComputedStyle(initials()).visibility).toBe('visible');
 first.dispatchEvent(new Event('load'));
 expect(first.hidden).toBe(false);
 expect(getComputedStyle(first).objectPosition).toBe('0% 0%');
 expect(getComputedStyle(avatar()).backgroundColor).toBe('rgba(0, 0, 0, 0)');
 expect(getComputedStyle(initials()).visibility).toBe('hidden');
 row.state=state({href:'#profile',sidebarAvatar:{initials:'HA',image:'/missing-avatar-b.png'}});await settled(row);
 expect(first.isConnected).toBe(false);
 expect(avatar().querySelector('img')!.hidden).toBe(true);
 expect(getComputedStyle(avatar()).backgroundColor).toBe(fallbackBackground);
 expect(getComputedStyle(initials()).visibility).toBe('visible');
 await expect.element(row.focusTarget!).toHaveAccessibleName('General');
 const projected=document.createElement('span');projected.slot='leading';projected.textContent='Override';row.append(projected);
 await expect.poll(()=>root.querySelector('[part=sidebar-avatar]')).toBeNull();
 projected.remove();
 await expect.poll(()=>root.querySelector('[part=sidebar-avatar]')).not.toBeNull();
 row.state=state({href:'#profile',sidebarAvatar:{initials:'US'}});await settled(row);
 expect(avatar().textContent).toBe('US');
 expect(avatar().querySelector('img')).toBeNull();
});
test('selected paint, actual target geometry and focus overrides remain effective styles',async()=>{
 const row=await mount({pressed:true});row.style.cssText='width:296px;--vyp-ha-row-selected-color:rgb(10,20,30);--vyp-ha-row-focus-background:rgb(4,5,6);--vyp-ha-focus-ring:solid 3px rgb(1,2,3);--vyp-ha-motion-duration:0ms';
 const surface=row.shadowRoot!.querySelector('.surface')!,layer=row.shadowRoot!.querySelector('.current-layer')!;expect(getComputedStyle(row.shadowRoot!.querySelector('.headline')!).color).toBe('rgb(10, 20, 30)');expect(getComputedStyle(layer).backgroundColor).toBe('rgb(10, 20, 30)');expect(getComputedStyle(layer).opacity).toBe('0.12');
 const box=row.focusTarget!.getBoundingClientRect();expect(box.height).toBeGreaterThanOrEqual(44);expect(box.width).toBeGreaterThanOrEqual(44);expect(getComputedStyle(row.shadowRoot!.querySelector('.headline')!).fontSize).toBe('14px');expect(getComputedStyle(row.shadowRoot!.querySelector('.supporting')!).fontSize).toBe('12px');
 await userEvent.keyboard('{Tab}');row.focus();expect(row.focusTarget!.matches(':focus-visible')).toBe(true);expect(getComputedStyle(surface).backgroundColor).toBe('rgb(4, 5, 6)');expect(getComputedStyle(surface).outlineColor).toBe('rgb(1, 2, 3)');expect(getComputedStyle(surface).outlineWidth).toBe('3px');
 row.style.setProperty('--ha-row-item-min-height','40px');row.style.setProperty('--ha-row-item-padding-block','0');row.state=state({description:''});await settled(row);expect(surface.getBoundingClientRect().height).toBe(40);expect(row.focusTarget!.getBoundingClientRect().height).toBe(44);
});

test('native row text has measurable contrast and distinct accessible name/help in both accessible themes',async()=>{
 const rgb=(value:string)=>value.match(/[\d.]+/gu)!.slice(0,3).map(Number),ratio=(a:number[],b:number[])=>{const luminance=(rgb:number[])=>rgb.map(value=>{const s=value/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 for(const theme of ['light','dark'])for(const selected of [false,true]){
  const scope=document.createElement('main');scope.dataset.vypHaContext='standalone';scope.dataset.vypHaTheme=theme;scope.dataset.vypHaProfile='accessible';scope.style.cssText='width:296px;background:var(--card-background-color)';document.body.append(scope);const row=await mount({pressed:selected});scope.append(row);await settled(row);await document.fonts.load('400 14px Roboto');const native=row.focusTarget!;
  await expect.element(native).toHaveAccessibleName('General');await expect.element(native).toHaveAccessibleDescription('Configure this application');
  const {violations,incomplete}=await axe.run(scope,{runOnly:{type:'rule',values:['color-contrast','label-content-name-mismatch']}});expect(violations).toEqual([]);for(const result of incomplete){expect(result.id).toBe('color-contrast');for(const node of result.nodes)expect(node.any.map(check=>check.data?.messageKey)).toEqual(['bgOverlap']);}
  const base=rgb(getComputedStyle(scope).backgroundColor),layer=row.shadowRoot!.querySelector('.current-layer')!,opacity=selected?Number(getComputedStyle(layer).opacity):0,tint=rgb(getComputedStyle(layer).backgroundColor),background=base.map((value,index)=>value*(1-opacity)+tint[index]*opacity);
  for(const name of ['headline','supporting']){const foreground=rgb(getComputedStyle(row.shadowRoot!.querySelector('.'+name)!).color);expect(ratio(foreground,background),theme+' '+selected+' '+name).toBeGreaterThanOrEqual(4.5);}
  scope.remove();
 }
});
