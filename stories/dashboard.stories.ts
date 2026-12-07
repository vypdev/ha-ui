import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {initialArgs, renderExample, type DashboardArgs} from './dashboard.example.js';

const meta = {
  title: 'Home Assistant/Dashboard presentation', component: 'vyp-ha-tile', tags: ['autodocs'],
  args: initialArgs, render: renderExample,
} satisfies Meta<DashboardArgs>;
export default meta;
type Story = StoryObj<DashboardArgs>;

export const Horizontal: Story = {};
export const Vertical: Story = {args: {variant: 'vertical', selected: true}};
export const Unavailable: Story = {args: {variant: 'unavailable'}};
export const HeadingWithBadge: Story = {args: {variant: 'heading'}};
export const Units: Story = {args: {variant: 'units'}};
export const RightToLeft: Story = {args: {rtl: true, variant: 'vertical'}};
export const Interactive: Story = {
  args: {variant: 'interactive'},
  play: async ({canvasElement}) => {
    const tile = canvasElement.querySelector('vyp-ha-tile')!;
    const heading = canvasElement.querySelector('vyp-ha-heading')!;
    const feature = canvasElement.querySelector('vyp-ha-button')!;
    await Promise.all([tile.updateComplete, heading.updateComplete, feature.updateComplete]);
    heading.shadowRoot!.querySelector('button')!.click();
    await waitFor(() => expect(canvasElement.querySelector('output')).toHaveTextContent(/Climate controls|Control de climatización/u));
    tile.shadowRoot!.querySelector<HTMLButtonElement>('.body')!.click();
    await waitFor(() => expect(tile.state?.selected).toBe(true));
    tile.shadowRoot!.querySelector<HTMLButtonElement>('button.icon-wrapper')!.click();
    await waitFor(() => expect(tile.state?.active).toBe(false));
    feature.shadowRoot!.querySelector('button')!.click();
    await waitFor(() => expect(canvasElement.querySelector('output')).toHaveTextContent(/Options|Opciones/u));
  },
};
