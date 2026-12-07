import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, userEvent, waitFor} from 'storybook/test';
import {renderExample, initialArgs, type ShellArgs} from './shell.example.js';

const meta = {title: 'Composition/Application Shell', component: 'vyp-ha-app-shell', tags: ['autodocs'],
  args: initialArgs, parameters: {ownsMainLandmark: true}, render: renderExample} satisfies Meta<ShellArgs>;
export default meta;
type Story = StoryObj<ShellArgs>;
export const Standalone: Story = {};
export const Embedded: Story = {args: {embedded: true}, parameters: {ownsMainLandmark: false}};
export const Narrow: Story = {
  args: {compact: true},
  play: async ({canvasElement}) => {
    const root = canvasElement.querySelector('vyp-ha-app-shell')!.shadowRoot!;
    const trigger = root.querySelector<HTMLButtonElement>('.toggle')!;
    await userEvent.click(trigger);
    await waitFor(() => expect(root.querySelector('dialog')!.matches(':modal')).toBe(true));
    await userEvent.click(root.querySelector<HTMLButtonElement>('.dismiss')!);
    await waitFor(() => expect(root.querySelector('dialog')!.open).toBe(false));
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  },
};
