import type {Meta,StoryObj} from '@storybook/web-components-vite';
import {expect,userEvent,waitFor} from 'storybook/test';
import {renderExample,initialArgs,type SettingsArgs} from './settings.example.js';
const meta={title:'Composition/Settings',component:'vyp-ha-settings-section',tags:['autodocs'],args:initialArgs,
 parameters:{docs:{description:{component:'Settings sections, responsive form rows and native form actions use the shared public components. Projected controls own their accessible labels and accepted values.'}}},render:renderExample} satisfies Meta<SettingsArgs>;
export default meta;type Story=StoryObj<SettingsArgs>;
export const Default:Story={};
export const Narrow:Story={args:{narrow:true,long:true,prefix:true},globals:{width:'narrow'}};
export const Spanish:Story={globals:{locale:'es',theme:'dark'}};
export const RightToLeft:Story={args:{rtl:true,long:true,narrow:true}};
export const ValidationError:Story={args:{invalid:true},play:async({canvasElement})=>{await expect(canvasElement.querySelector('vyp-ha-form-row')!.shadowRoot!.querySelector('[role=alert]')!).toHaveTextContent('Review the name');}};
export const Pending:Story={args:{pending:true}};
export const Slim:Story={args:{slim:true}};
export const StickyActions:Story={args:{sticky:true}};
export const Submit:Story={play:async({canvasElement})=>{const save=canvasElement.querySelectorAll('vyp-ha-button')[1].shadowRoot!.querySelector('button')!;await userEvent.click(save);await waitFor(()=>expect(canvasElement.querySelector('[role=status]')!).toHaveTextContent('Preferences saved'));}};
