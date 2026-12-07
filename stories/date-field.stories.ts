import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {initialArgs, renderExample, type DateFieldArgs} from './date-field.example.js';

const meta = {
  title: 'Forms/Date field',
  component: 'vyp-ha-date-field',
  tags: ['autodocs'],
  args: initialArgs,
  argTypes: {value: {control: 'text'}, submitted: {table: {disable: true}}},
  render: renderExample,
} satisfies Meta<DateFieldArgs>;
export default meta;
type Story = StoryObj<DateFieldArgs>;

export const Default: Story = {
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    const field = form.querySelector('vyp-ha-date-field')!;
    await field.updateComplete;
    field.shadowRoot!.querySelector('input')!.click();
    await field.updateComplete;
    field.shadowRoot!.querySelector<HTMLButtonElement>('[data-date="2024-02-29"]')!.click();
    await expect(new FormData(form).get('date')).toBe('2024-02-28');
    field.shadowRoot!.querySelector<HTMLButtonElement>('.confirm')!.click();
    await waitFor(() => expect(field.value).toBe('2024-02-29'));
    form.requestSubmit();
    await expect(canvasElement.querySelector('output')).toHaveTextContent('2024-02-29');
    form.reset();
    await expect(field.value).toBe('2024-02-28');
  },
};
export const Empty: Story = {args: {value: null}};
export const Error: Story = {args: {value: '2024-01-31', error: true}};
export const ReadOnly: Story = {args: {readOnly: true}};
export const Disabled: Story = {
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    await form.querySelector('vyp-ha-date-field')!.updateComplete;
    form.requestSubmit();
    await expect(canvasElement.querySelector('output')).toBeEmptyDOMElement();
  },
};
export const RightToLeft: Story = {
  args: {rtl: true, value: '2024-02-29'},
};
export const OpenCalendar: Story = {
  play: async ({canvasElement}) => {
    const field = canvasElement.querySelector('vyp-ha-date-field')!;
    await field.updateComplete;
    field.shadowRoot!.querySelector('input')!.click();
    await waitFor(() => expect(field.shadowRoot!.querySelector('dialog')).toHaveAttribute('open'));
  },
};
