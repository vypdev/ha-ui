import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {dateRangeFormValue, dateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
import {defaultRange, initialArgs, renderExample, type DateRangeArgs} from './date-range-field.example.js';

const meta = {
  title: 'Forms/Date range', component: 'vyp-ha-date-range-field', tags: ['autodocs'],
  args: initialArgs,
  argTypes: {value: {control: 'object'}, appearance: {control: 'radio', options: ['field', 'toolbar']}, submitted: {table: {disable: true}}},
  render: renderExample,
} satisfies Meta<DateRangeArgs>;
export default meta;
type Story = StoryObj<DateRangeArgs>;

export const Default: Story = {
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    const field = form.querySelector('vyp-ha-date-range-field')!;
    await field.updateComplete;
    const root = field.shadowRoot!;
    root.querySelector<HTMLButtonElement>('#trigger')!.click();
    await field.updateComplete;
    root.querySelector<HTMLButtonElement>('[data-date="2024-02-29"]')!.click();
    await field.updateComplete;
    root.querySelector<HTMLButtonElement>('[data-date="2024-03-01"]')!.click();
    await field.updateComplete;
    root.querySelector<HTMLButtonElement>('.confirm')!.click();
    const accepted = dateRangeValue({start: {...defaultRange.start, date: '2024-02-29'}, end: defaultRange.end});
    await waitFor(() => expect(field.value).toEqual(accepted));
    form.requestSubmit();
    await expect(canvasElement.querySelector('output')).toHaveTextContent(dateRangeFormValue(accepted));
    form.reset();
    await waitFor(() => expect(field.value).toEqual(defaultRange));
  },
};
export const Empty: Story = {args: {value: null}};
export const HistoryToolbar: Story = {
  args: {appearance: 'toolbar', timePicker: true},
  render: (args, context) => renderExample(args, context, true),
};
export const ReadOnly: Story = {args: {readOnly: true}};
export const Disabled: Story = {
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    await form.querySelector('vyp-ha-date-range-field')!.updateComplete;
    form.requestSubmit();
    await expect(canvasElement.querySelector('output')).toBeEmptyDOMElement();
  },
};
export const ValidationError: Story = {args: {error: 'The history range is no longer available.'}};
export const OpenCalendar: Story = {
  args: {value: null},
  play: async ({canvasElement}) => {
    const field = canvasElement.querySelector('vyp-ha-date-range-field')!;
    await field.updateComplete;
    field.shadowRoot!.querySelector<HTMLButtonElement>('#trigger')!.click();
    await waitFor(() => expect(field.shadowRoot!.querySelector('dialog')).toHaveAttribute('open'));
  },
};
export const TimedRange: Story = {
  args: {timePicker: true, rtl: true},
  play: async ({canvasElement}) => {
    const form = canvasElement.querySelector('form')!;
    const field = form.querySelector('vyp-ha-date-range-field')!;
    await field.updateComplete;
    field.shadowRoot!.querySelector<HTMLButtonElement>('#trigger')!.click();
    await waitFor(() => expect(field.shadowRoot!.querySelector('dialog')).toHaveAttribute('open'));
    await expect(new FormData(form).get('window')).toBe(dateRangeFormValue(defaultRange));
  },
};
