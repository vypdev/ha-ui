import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, userEvent, waitFor} from 'storybook/test';
import type {HaSections} from '@vypdev/ha-ui/sections';
import {renderDashboardSidebar, renderEditableDashboard, renderExample, renderSizeEditor, initialArgs, type SectionsArgs} from './sections.example.js';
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
export const DashboardSidebar: Story = {render: renderDashboardSidebar, args: {sidebarMode: 'switch', sidebarLanguage: 'auto', masonry: true},
  argTypes: {sidebarLanguage: {name: 'Dashboard language', control: 'select', options: ['auto', 'ar']}},
  parameters: {ownsMainLandmark: true, fullBleed: true}};
export const DashboardSidebarStacked: Story = {...DashboardSidebar, args: {...DashboardSidebar.args, sidebarMode: 'stack'}};
export const DashboardSidebarHidden: Story = {...DashboardSidebar, args: {...DashboardSidebar.args, sidebarMode: 'hidden'}};
export const EditableDashboard: Story = {
  render: renderEditableDashboard,
  play: async ({canvasElement}) => {
    const view = canvasElement.querySelector('vyp-ha-sections-view')!;
    await view.updateComplete;
    const group = (id: string) => view.querySelector<HaSections>(`vyp-ha-sections[slot="${id}"]`)!;
    const create = view.shadowRoot!.querySelector<HTMLButtonElement>('[part=create-section]')!;
    const selectCard = async (id: string) => {
      const current = group(id);
      await current.updateComplete;
      await userEvent.click(current.shadowRoot!.querySelector<HTMLButtonElement>('[part=reorder-handle]')!);
    };
    await selectCard('climate');
    await userEvent.click(create);
    await waitFor(() => expect(group('section-2')?.querySelector('vyp-ha-tile')).toBeTruthy());
    await userEvent.click(create);
    await waitFor(() => expect(group('section-3')).toBeTruthy());
    await selectCard('section-2');
    await userEvent.click(view.shadowRoot!.querySelector<HTMLButtonElement>('[data-transfer-panel=section-3] button.transfer-destination')!);
    await waitFor(() => expect(group('section-3').querySelector('vyp-ha-tile')).toBeTruthy());
  },
};
export const EditableDashboardRTL: Story = {...EditableDashboard, args: {masonry: true, rtl: true}};
export const CardSize: Story = {render: renderSizeEditor};
export const CardEditor: Story = {
  render: renderCardEditor,
  args: {editorAvailability: 'available'},
  argTypes: {editorAvailability: {name: 'Example entity availability', control: 'select',
    options: ['available', 'unavailable', 'unknown']}},
};
export const CardEditorLayout: Story = {render: renderCardEditor, args: {editorPanel: 'layout', double: true}};
export const CardEditorVisibility: Story = {render: renderCardEditor, args: {editorPanel: 'visibility'}};
