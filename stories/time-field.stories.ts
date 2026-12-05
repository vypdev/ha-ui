import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {initialArgs, renderExample, type TimeFieldArgs} from './time-field.example.js';

const meta = {
  title: 'Forms/Time field',
  component: 'vyp-ha-time-field',
  tags: ['autodocs'],
  args: initialArgs,
  argTypes: {clock: {control: 'select', options: ['locale', 12, 24]}, precision: {control: 'select', options: ['minute', 'second', 'millisecond']}, submitted: {table: {disable: true}}},
  render: renderExample,
} satisfies Meta<TimeFieldArgs>;
export default meta;
type Story = StoryObj<TimeFieldArgs>;

export const Default: Story = {
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    const field = form.querySelector('vyp-ha-time-field')!;
    await field.updateComplete;
    const minute = field.shadowRoot!.querySelector<HTMLInputElement>('#minute')!;
    minute.value = '15';
    minute.dispatchEvent(new Event('input'));
    await expect(new FormData(form).get('time')).toBe('08:05');
    minute.dispatchEvent(new Event('change'));
    await waitFor(() => expect(field.value).toBe('08:15'));
    form.requestSubmit();
    await expect(canvasElement.querySelector('output')).toHaveTextContent('08:15');
    form.reset();
    await waitFor(() => expect(field.value).toBe('08:05'));
  },
};
export const Empty: Story = {args: {value: null}};
export const Milliseconds: Story = {args: {value: '17:13:59.07', clock: 24, precision: 'millisecond', rtl: true}};
export const ReadOnly: Story = {args: {readOnly: true}};
export const Disabled: Story = {
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    await form.querySelector('vyp-ha-time-field')!.updateComplete;
    form.requestSubmit();
    await expect(canvasElement.querySelector('output')).toBeEmptyDOMElement();
  },
};
export const Error: Story = {args: {error: 'Schedule conflicts with another event.'}};
