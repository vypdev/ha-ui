import type {Meta,StoryObj} from '@storybook/web-components-vite';
import {expect,waitFor} from 'storybook/test';
import {initialArgs,renderExample,type Args} from './interactive-list.example.js';
import type {HaList} from '@vypdev/ha-ui/list';
const meta={title:'Lists/List',component:'vyp-ha-list',tags:['autodocs'],args:{...initialArgs,list:true,links:true,current:'general'},argTypes:{list:{table:{disable:true}},last:{table:{disable:true}}},parameters:{docs:{description:{component:'A named navigation or mixed action list reuses the native row renderer. Keyboard focus, current route and secondary commands remain distinct; the example owns its route model.'}}},render:renderExample} satisfies Meta<Args>;
export default meta;type Story=StoryObj<Args>;
async function settled(list:HaList){while(!await list.updateComplete){}await Promise.all([...list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')].map(async row=>{while(!await row.updateComplete){}}));}
export const Default:Story={play:async({canvasElement})=>{const list=canvasElement.querySelector<HaList>('vyp-ha-list')!;await settled(list);list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')[1].click();await waitFor(()=>expect(list.state!.items.find(item=>item.current)!.id).toBe('areas'));}};
export const Actions:Story={args:{links:false,toggle:true,current:null}};
export const Mixed:Story={args:{links:false,mixed:true,toggle:true,current:'areas'}};
export const WithSecondary:Story={args:{secondary:true,icons:true}};
export const Disabled:Story={args:{disabled:true}};
export const Unavailable:Story={args:{disableMiddle:true,current:'areas'}};
export const LongLabel:Story={args:{longLabel:true,secondary:true}};
export const Empty:Story={args:{empty:true},play:async({canvasElement})=>{const list=canvasElement.querySelector<HaList>('vyp-ha-list')!;await settled(list);expect(list.state!.items).toHaveLength(0);expect(list.shadowRoot!.querySelectorAll('vyp-ha-interactive-row')).toHaveLength(0);}};
export const Reversed:Story={args:{reverse:true,icons:true}};
export const Compact:Story={args:{compact:true,icons:true}};
export const Rtl:Story={args:{rtl:true,icons:true,secondary:true}};
export const SpanishDarkNarrow:Story={globals:{locale:'es',theme:'dark',width:'narrow',motion:'reduced'}};
