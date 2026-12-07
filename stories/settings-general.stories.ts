import type {Meta,StoryObj} from '@storybook/web-components-vite';
import {initialGeneralSettingsArgs,renderGeneralSettings as renderExample,type GeneralSettingsArgs} from './settings-general.example.js';

const meta = {
  title:'Composition/General settings',
  args:initialGeneralSettingsArgs,
  render:renderExample,
  parameters:{fullBleed:true,docs:{description:{component:'Three settings cards using the package layout stylesheet and controlled fields. The example uses its own settings data and save handler.'}}},
} satisfies Meta<GeneralSettingsArgs>;

export default meta;
type Story = StoryObj<GeneralSettingsArgs>;

export const Default:Story = {};
export const Narrow:Story = {globals:{locale:'es',theme:'dark',width:'narrow'}};
export const RightToLeft:Story = {args:{rtl:true},globals:{locale:'es',theme:'dark'}};
