import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {initialArgs, renderExample, type Args} from './button-toggle-group.example.js';

const meta = {
  title: 'Controls/Button toggle group',
  args: initialArgs,
  render: renderExample,
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;
export const Icons: Story = {};
export const FullWidth: Story = {args: {icons: false, fullWidth: true, nowrap: false}};
export const RightToLeft: Story = {args: {rtl: true}, globals: {theme: 'dark', width: 'narrow'}};
