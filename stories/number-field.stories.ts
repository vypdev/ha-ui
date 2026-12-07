import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {initialArgs, renderExample, type NumberFieldArgs} from './number-field.example.js';

const meta = {
  title: 'Forms/Number field',
  component: 'vyp-ha-number-field',
  tags: ['autodocs'],
  args: initialArgs,
  argTypes: {value: {control: 'number'}, submitted: {table: {disable: true}}},
  render: renderExample,
} satisfies Meta<NumberFieldArgs>;
export default meta;
type Story = StoryObj<NumberFieldArgs>;

export const Default: Story = {
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    const field = form.querySelector('vyp-ha-number-field')!;
    await field.updateComplete;
    const input = field.shadowRoot!.querySelector('input')!;
    input.value = '22';
    input.dispatchEvent(new InputEvent('input', {bubbles: true, composed: true}));
    await waitFor(() => expect(field.value).toBe(22));
    form.requestSubmit();
    await expect(canvasElement.querySelector('output')).toHaveTextContent('22 °C');
    form.reset();
    await expect(field.value).toBe(21.5);
  },
};
export const Error: Story = {args: {value: 41, error: true}};
export const ReadOnly: Story = {args: {readOnly: true}};
export const Disabled: Story = {
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    await form.querySelector('vyp-ha-number-field')!.updateComplete;
    form.requestSubmit();
    await expect(canvasElement.querySelector('output')).toBeEmptyDOMElement();
  },
};
export const SpanishDarkNarrow: Story = {
  globals: {locale: 'es', theme: 'dark', width: 'narrow'},
  args: {rtl: true, value: -2.5},
};
