import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {renderExample, renderSizeEditor, initialArgs, type SectionsArgs} from './sections.example.js';
import {renderCardEditor} from './section-card-editor.example.js';

const meta = {title: 'Composition/Sections', component: 'vyp-ha-sections', tags: ['autodocs'], args: initialArgs, render: renderExample} satisfies Meta<SectionsArgs>;
export default meta;
type Story = StoryObj<SectionsArgs>;
export const Default: Story = {};
export const Masonry: Story = {args: {masonry: true}};
export const Narrow: Story = {args: {compact: true, masonry: true}};
export const RTL: Story = {args: {masonry: true, rtl: true}};
export const DoubleWidth: Story = {args: {double: true, masonry: true}};
export const Dashboard: Story = {args: {view: true}};
export const DenseDashboard: Story = {args: {view: true, dense: true, masonry: true, rtl: true}};
export const CardSize: Story = {render: renderSizeEditor};
export const CardEditor: Story = {render: renderCardEditor};
export const CardEditorLayout: Story = {render: renderCardEditor, args: {editorPanel: 'layout', double: true}};
