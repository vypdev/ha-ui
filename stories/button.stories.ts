import type {Meta,StoryObj} from '@storybook/web-components-vite';
import {expect,waitFor} from 'storybook/test';
import {renderExample,renderVariants,renderDisclosure,type Args} from './button.example.js';
import type {HaButton} from '@vypdev/ha-ui/button';
const meta={title:'Buttons/Actions',component:'vyp-ha-button',tags:['autodocs'],
 args:{label:'',variant:'neutral',size:'medium',type:'button',disabled:false,loading:false,iconOnly:false,pressed:null,cancelRequest:false,invalidField:false,noValidate:false,fieldValue:'Kitchen',requests:0,submissions:0,resets:0,lastSubmission:''},
 argTypes:{label:{control:'text',description:'Empty chooses the example locale; the core always receives a nonempty label.'},variant:{control:'select',options:['primary','neutral','danger','success','warning','plain','outlined','filled']},size:{control:'select',options:['small','medium','large','extra-large']},type:{control:'select',options:['button','submit','reset']},pressed:{control:'select',options:[null,false,true]},disabled:{control:'boolean'},loading:{control:'boolean'},iconOnly:{control:'boolean'},cancelRequest:{control:'boolean'},invalidField:{control:'boolean'},noValidate:{control:'boolean'},fieldValue:{table:{disable:true}},requests:{table:{disable:true}},submissions:{table:{disable:true}},resets:{table:{disable:true}},lastSubmission:{table:{disable:true}}},
 parameters:{docs:{description:{component:'One production button, controlled busy/pressed state and inert leading/trailing icon slots. Native click and typed ha-press-request cancellation both prevent defaults. A real hidden light-DOM button is the exposed submitter: native validation, FormData and implicit Enter use it. The host itself is not an HTMLButtonElement submitter. The native target stays at least 44px around the separately painted HA surface. The loading status is localized and keeps focus. The surrounding form uses the real shared text field. React, Vue, Angular and Svelte bindings use this renderer. The catalog declares accessible accent overrides; the original HA palette is calibrated independently.'}}},render:renderExample,
} satisfies Meta<Args>;
export default meta;
type Story=StoryObj<Args>;
export const Default:Story={play:async({canvasElement})=>{const button=canvasElement.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;button.click();await waitFor(()=>expect(canvasElement.querySelector('[role=status]')!.getAttribute('data-requests')).toBe('1'));}};
export const Variants:Story={render:renderVariants};
export const Disabled:Story={args:{disabled:true}};
export const Loading:Story={args:{loading:true}};
export const IconOnly:Story={args:{iconOnly:true,label:'Add task'}};
export const Pressed:Story={args:{pressed:false},play:async({canvasElement})=>{const button=canvasElement.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;button.click();await waitFor(()=>expect(button.state.pressed).toBe(true));button.click();await waitFor(()=>expect(button.state.pressed).toBe(false));}};
export const Submit:Story={args:{type:'submit'},play:async({canvasElement})=>{const button=canvasElement.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;button.click();await waitFor(()=>expect(canvasElement.querySelector('[role=status]')!.textContent).toContain('Kitchen / save'));}};
export const InvalidRequired:Story={args:{type:'submit',invalidField:true},play:async({canvasElement})=>{const button=canvasElement.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;button.click();await waitFor(()=>expect(canvasElement.querySelector('vyp-ha-field')!.shadowRoot!.querySelector('input')!.getAttribute('aria-invalid')).toBe('true'));await expect(canvasElement.querySelector('[role=status]')!.getAttribute('data-submissions')).toBe('0');}};
export const SkipValidation:Story={args:{type:'submit',invalidField:true,noValidate:true},play:async({canvasElement})=>{const button=canvasElement.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;button.click();await waitFor(()=>expect(canvasElement.querySelector('[role=status]')!.getAttribute('data-submissions')).toBe('1'));}};
export const Reset:Story={args:{type:'reset',fieldValue:'Edited'},play:async({canvasElement})=>{const button=canvasElement.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;button.click();await waitFor(()=>expect(canvasElement.querySelector('[role=status]')!.getAttribute('data-resets')).toBe('1'));}};
export const Canceled:Story={args:{type:'submit',cancelRequest:true},play:async({canvasElement})=>{const button=canvasElement.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;button.click();await waitFor(()=>expect(canvasElement.querySelector('[role=status]')!.getAttribute('data-requests')).toBe('1'));await expect(canvasElement.querySelector('[role=status]')!.getAttribute('data-submissions')).toBe('0');}};
export const SpanishDarkNarrow:Story={globals:{locale:'es',theme:'dark',width:'narrow',motion:'reduced'}};

export const Disclosure:Story={render:renderDisclosure,play:async({canvasElement})=>{
 const button=canvasElement.querySelector<HaButton>('vyp-ha-button')!;await button.updateComplete;
 const native=button.shadowRoot!.querySelector('button')!,panel=canvasElement.querySelector<HTMLElement>('section[id]')!;
 await expect(native.ariaControlsElements).toEqual([panel]);await expect(panel.hidden).toBe(true);
 button.click();await waitFor(()=>expect(native.getAttribute('aria-expanded')).toBe('true'));await expect(panel.hidden).toBe(false);
 const cancel=(event:Event)=>event.preventDefault();button.addEventListener('ha-press-request',cancel,{capture:true});button.click();await expect(panel.hidden).toBe(false);button.removeEventListener('ha-press-request',cancel,{capture:true});
 button.click();await waitFor(()=>expect(panel.hidden).toBe(true));await expect(native.ariaControlsElements).toEqual([panel]);
}};
