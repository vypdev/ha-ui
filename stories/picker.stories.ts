import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {initialArgs, renderExample, type PickerArgs} from './picker.example.js';

const meta = {
  title: 'Home Assistant/Pickers', component: 'vyp-ha-picker', tags: ['autodocs'],
  args: initialArgs, render: renderExample,
} satisfies Meta<PickerArgs>;
export default meta;
type Story = StoryObj<PickerArgs>;

export const Entity: Story = {};
export const EntitySpanishDarkNarrow: Story = {globals: {locale: 'es', theme: 'dark', width: 'narrow', motion: 'reduced'}};
export const Area: Story = {args: {kind: 'area', value: 'kitchen', rtl: true}};
export const Icon: Story = {args: {kind: 'icon', value: 'mdi:lightbulb'}};
export const Color: Story = {args: {kind: 'color', value: 'teal'}};
export const Regional: Story = {args: {kind: 'generic', value: 'Europe/Madrid'}};
export const MissingArea: Story = {args: {kind: 'area', value: 'unknown', empty: true}};
export const Disabled: Story = {args: {kind: 'icon', value: 'mdi:door', disabled: true}};
export const Interactive: Story = {
  play: async ({canvasElement}) => {
    const picker = canvasElement.querySelector('vyp-ha-picker')!;
    await picker.updateComplete;
    picker.shadowRoot!.querySelector<HTMLButtonElement>('.trigger')!.click();
    await waitFor(() => expect(picker.shadowRoot!.querySelector('[role=listbox]')).not.toBeNull());
    const query = picker.shadowRoot!.querySelector<HTMLInputElement>('input')!;
    query.value = 'light.desk';
    query.dispatchEvent(new InputEvent('input', {bubbles: true}));
    await waitFor(() => expect(picker.shadowRoot!.querySelectorAll('[role=option]')).toHaveLength(1));
    picker.shadowRoot!.querySelector<HTMLElement>('[role=option]')!.click();
    await waitFor(() => expect(picker.state?.value).toBe('light.desk'));
    picker.shadowRoot!.querySelector<HTMLButtonElement>('.icon-button')!.click();
    await waitFor(() => expect(picker.state?.value).toBeNull());
  },
};
