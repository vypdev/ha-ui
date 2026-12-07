import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {initialArgs, renderExample, type SliderArgs} from './slider.example.js';

const meta = {
  title: 'Forms/Slider',
  component: 'vyp-ha-slider',
  tags: ['autodocs'],
  args: initialArgs,
  argTypes: {value: {control: {type: 'range', min: 0, max: 100, step: 5}}},
  render: renderExample,
} satisfies Meta<SliderArgs>;
export default meta;
type Story = StoryObj<SliderArgs>;

export const Default: Story = {
  play: async ({canvasElement}) => {
    const host = canvasElement.querySelector('vyp-ha-slider')!;
    await host.updateComplete;
    const control = host.shadowRoot!.querySelector('input')!;
    control.value = '60';
    control.dispatchEvent(new InputEvent('input', {bubbles: true, composed: true}));
    await waitFor(() => expect(host.value).toBe(60));
    await expect(new FormData(canvasElement.querySelector('form')!).get('brightness')).toBe('60');
    canvasElement.querySelector('form')!.reset();
    await expect(host.value).toBe(50);
  },
};
export const Markers: Story = {args: {markers: true, medium: true, value: 50}};
export const Disabled: Story = {args: {disabled: true}};
export const RightToLeft: Story = {args: {rtl: true, value: 65}};
