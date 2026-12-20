import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {renderExample} from './masonry.example.js';

const meta = {
  title: 'Composition/Masonry view', component: 'vyp-ha-masonry-view', tags: ['autodocs'],
  parameters: {fullBleed: true},
  render: renderExample,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const NativeFiveTiles: Story = {};
