import {afterEach,expect,test,vi} from 'vitest';
import {page} from 'vitest/browser';
import {progressState} from '../../packages/core/src/progress-contracts.js';
import {registerProgress} from '../../packages/core/src/components/progress.js';
registerProgress();afterEach(()=>document.body.replaceChildren());
test('progress is initially absent, then exposes accepted native ARIA values and literal localized text',async()=>{
 const host=document.createElement('vyp-ha-progress');host.style.cssText='width:300px;--vyp-ha-motion-duration:0ms';document.body.append(host);await host.updateComplete;expect(host.shadowRoot!.querySelector('[role=progressbar]')).toBeNull();
 host.state=progressState({label:'<b>Download</b>',value:75,max:200,valueText:'37,5 %'});await host.updateComplete;const bar=host.shadowRoot!.querySelector<HTMLElement>('[role=progressbar]')!,indicator=host.shadowRoot!.querySelector<HTMLElement>('.indicator')!;
 await expect.element(page.getByRole('progressbar',{name:'<b>Download</b>',exact:true})).toBeVisible();expect(host.shadowRoot!.querySelector('b')).toBeNull();expect(bar.getAttribute('aria-valuenow')).toBe('75');expect(bar.getAttribute('aria-valuemax')).toBe('200');expect(bar.getAttribute('aria-valuemin')).toBe('0');expect(bar.getAttribute('aria-valuetext')).toBe('37,5 %');expect(indicator.getBoundingClientRect().width).toBe(112.5);
 host.state=progressState({label:'Completed',value:100});await host.updateComplete;expect(indicator.getBoundingClientRect().width).toBe(300);expect(bar.hasAttribute('aria-valuetext')).toBe(false);expect(bar.hasAttribute('data-indeterminate')).toBe(false);
 const previous=host.state;expect(()=>{host.state={label:'Bad',value:Infinity} as never;}).toThrow('invalid_progress');expect(host.state).toBe(previous);host.hidden=true;expect(getComputedStyle(host).display).toBe('none');
});
test('unknown progress retains a full static uncertainty cue with inherited zero motion and updates without polling',async()=>{
 const root=document.createElement('section'),host=document.createElement('vyp-ha-progress');root.style.setProperty('--vyp-ha-motion-duration','0ms');host.style.width='300px';host.state=progressState({label:'Preparing',loading:true});root.append(host);document.body.append(root);await host.updateComplete;
 const bar=host.shadowRoot!.querySelector<HTMLElement>('.progress-bar')!,indicator=host.shadowRoot!.querySelector<HTMLElement>('.indicator')!;expect(bar.hasAttribute('aria-valuenow')).toBe(false);expect(bar.hasAttribute('data-indeterminate')).toBe(true);expect(indicator.getBoundingClientRect().width).toBe(300);expect(indicator.getBoundingClientRect().x).toBe(bar.getBoundingClientRect().x);expect(getComputedStyle(indicator).backgroundImage).toContain('repeating-linear-gradient');expect(getComputedStyle(indicator).animationDuration).toBe('0s');
 root.style.setProperty('--vyp-ha-motion-duration','50ms');expect(getComputedStyle(indicator).animationDuration).toBe('0.05s');await expect.poll(()=>indicator.getBoundingClientRect().width).toBe(150);
 root.style.setProperty('--vyp-ha-motion-duration','0ms');expect(indicator.getBoundingClientRect().width).toBe(300);host.dir='rtl';expect(indicator.getBoundingClientRect().x).toBe(bar.getBoundingClientRect().x);
 host.state=progressState({label:'Preparing',value:0,loading:true});await host.updateComplete;expect(indicator.getBoundingClientRect().width).toBe(0);expect(getComputedStyle(bar,'::after').opacity).toBe('0');expect(bar.getAttribute('aria-valuenow')).toBe('0');
});
test('normal HA aliases, appearance changes and independent instances keep separate accepted progress',async()=>{
 const a=document.createElement('vyp-ha-progress'),b=document.createElement('vyp-ha-progress');a.state=progressState({label:'First',value:20});b.state=progressState({label:'Second',value:80,loading:true});a.style.cssText='width:200px;--vyp-ha-motion-duration:0ms;--ha-progress-bar-track-height:8px;--ha-progress-bar-border-radius:4px;--ha-progress-bar-indicator-color:rgb(23,107,72)';b.style.cssText='width:200px;--vyp-ha-motion-duration:0ms';document.body.append(a,b);await Promise.all([a.updateComplete,b.updateComplete]);
 const indicator=a.shadowRoot!.querySelector<HTMLElement>('.indicator')!,bar=a.shadowRoot!.querySelector<HTMLElement>('.progress-bar')!;expect(getComputedStyle(indicator).backgroundColor).toBe('rgb(23, 107, 72)');expect(bar.getBoundingClientRect().height).toBe(8);expect(getComputedStyle(bar).borderRadius).toBe('4px');expect(indicator.getBoundingClientRect().width).toBe(40);expect(b.shadowRoot!.querySelector<HTMLElement>('.indicator')!.getBoundingClientRect().width).toBe(160);
 a.style.setProperty('--ha-progress-bar-indicator-color','rgb(10,20,30)');expect(getComputedStyle(indicator).backgroundColor).toBe('rgb(10, 20, 30)');a.remove();document.body.append(a);await a.updateComplete;expect(a.state!.value).toBe(20);expect(b.state!.value).toBe(80);
});
test('determinate progress follows the native tip theme and contains RTL endpoint overflow',async()=>{
 const root=document.createElement('section'),host=document.createElement('vyp-ha-progress');
 root.style.cssText='width:200px;overflow:auto;--vyp-ha-motion-duration:0ms;--ha-progress-bar-track-height:8px';
 host.state=progressState({label:'Preparing',value:75,max:200,loading:true});
 root.append(host);document.body.append(root);await host.updateComplete;

 const tip=host.shadowRoot!.querySelector<HTMLElement>('.progress-tip')!;
 expect(tip).not.toBeNull();
 const bar=host.shadowRoot!.querySelector<HTMLElement>('.progress-bar')!;
 const box=()=>tip.getBoundingClientRect();
 expect(getComputedStyle(tip).backgroundImage).toBe('none');
 expect(getComputedStyle(tip).pointerEvents).toBe('none');
 expect(tip.closest('[aria-hidden=true]')).not.toBeNull();
 expect([box().width,box().height]).toEqual([16,16]);
 expect(box().left-bar.getBoundingClientRect().left).toBe(67);

 root.style.setProperty('--ha-progress-bar-indicator-highlight-image','linear-gradient(red, blue)');
 root.style.setProperty('--ha-progress-bar-indicator-highlight-width','38px');
 root.style.setProperty('--ha-progress-bar-track-height','9px');
 expect(getComputedStyle(tip).backgroundImage).toContain('linear-gradient');
 expect([box().width,box().height]).toEqual([38,18]);
 expect(getComputedStyle(tip).transitionDuration).toBe('0s');
 expect(bar.getAttribute('aria-valuenow')).toBe('75');
 expect(bar.getAttribute('aria-valuemax')).toBe('200');

 root.dir='rtl';
 host.state=progressState({label:'Complete',value:200,max:200});await host.updateComplete;
 expect(box().left-bar.getBoundingClientRect().left).toBe(-38);
 expect(root.scrollWidth).toBe(root.clientWidth);

 host.state=progressState({label:'Preparing'});await host.updateComplete;
 expect(host.shadowRoot!.querySelector('.progress-tip')).toBeNull();
 expect(bar.hasAttribute('aria-valuenow')).toBe(false);
});
test('passive progress contributes no form entry, focus stop, operation or value request',async()=>{
 const form=document.createElement('form'),host=document.createElement('vyp-ha-progress'),before=document.createElement('button'),after=document.createElement('button'),requested=vi.fn();before.type=after.type='button';host.state=progressState({label:'Task',value:50});host.setAttribute('name','task');host.addEventListener('ha-value-request',requested);form.append(before,host,after);document.body.append(form);await host.updateComplete;host.click();host.state=progressState({label:'Task',value:60});await host.updateComplete;expect(requested).not.toHaveBeenCalled();expect([...new FormData(form)]).toEqual([]);expect(host.tabIndex).toBe(-1);expect(host.shadowRoot!.querySelector('button,input,[tabindex]')).toBeNull();
});
test('progress registration reuses the canonical definition and preserves a foreign constructor',()=>{
 expect(registerProgress()).toBe(registerProgress(customElements));class Foreign extends HTMLElement{}expect(()=>registerProgress({get:()=>Foreign} as unknown as CustomElementRegistry)).toThrow(/vyp-ha-progress registration conflict/u);
});
