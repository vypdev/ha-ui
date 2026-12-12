import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {initialArgs, renderExample, type Args} from './application-cards.example.js';

const meta = {
  title: 'Composition/Application cards',
  parameters: {fullBleed: true},
  args: initialArgs,
  render: renderExample,
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;
export const Default: Story = {};
export const RightToLeft: Story = {args: {rtl: true}, globals: {theme: 'dark', width: 'narrow'}};
