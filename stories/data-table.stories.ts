import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {initialArgs, renderExample, type DataTableArgs} from './data-table.example.js';

const meta = {
  title: 'Tables/Data table', component: 'vyp-ha-data-table', tags: ['autodocs'],
  args: initialArgs, argTypes: {current: {table: {disable: true}}, command: {table: {disable: true}}}, render: renderExample,
} satisfies Meta<DataTableArgs>;
export default meta;
type Story = StoryObj<DataTableArgs>;

export const Default: Story = {};
export const Interactive: Story = {
  play: async ({canvasElement}) => {
    const table = canvasElement.querySelector('vyp-ha-data-table')!;
    await table.updateComplete;
    table.shadowRoot!.querySelector<HTMLButtonElement>('.sort')!.click();
    await waitFor(() => expect(table.state?.sort).toEqual({column: 'entity', direction: 'ascending'}));
    table.shadowRoot!.querySelector<HTMLButtonElement>('.row-command')!.click();
    await waitFor(() => expect(canvasElement.querySelector('output')).toHaveTextContent('meter'));
    const propose = (detail: object) => table.dispatchEvent(new CustomEvent('ha-data-table-request', {detail, bubbles: true, cancelable: true}));
    propose({kind: 'group', column: 'area'});
    await waitFor(() => expect(table.state?.groupBy).toBe('area'));
    propose({kind: 'group-toggle', group: 'Utility room', expanded: false});
    await waitFor(() => expect(table.state?.collapsed).toEqual(['Utility room']));
    propose({kind: 'group-toggle', group: 'Utility room', expanded: true});
    await waitFor(() => expect(table.state?.collapsed).toHaveLength(0));
    const groups = ['Living room', 'Utility room', 'Kitchen'];
    propose({kind: 'groups-toggle', groups, expanded: false});
    await waitFor(() => expect(table.state?.collapsed).toEqual(groups));
    propose({kind: 'groups-toggle', groups, expanded: true});
    await waitFor(() => expect(table.state?.collapsed).toHaveLength(0));
    propose({kind: 'selection-mode', enabled: true});
    await waitFor(() => expect(table.state?.selectionMode).toBe(true));
    propose({kind: 'selection', scope: 'row', rows: ['meter'], checked: true});
    await waitFor(() => expect(table.state?.selected).toEqual(['meter']));
    propose({kind: 'selection', scope: 'row', rows: ['meter'], checked: false});
    await waitFor(() => expect(table.state?.selected).toHaveLength(0));
    propose({kind: 'page', page: 1});
    await waitFor(() => expect(table.state?.page).toBe(1));
    propose({kind: 'row-action', rowId: 'meter', actionId: 'edit'});
    await waitFor(() => expect(canvasElement.querySelector('output')).toHaveTextContent('meter · edit'));
    table.shadowRoot!.querySelector<HTMLButtonElement>('.column-settings-trigger')!.click();
    const settings = table.shadowRoot!.querySelector<HTMLElementTagNameMap['vyp-ha-dialog']>('.column-settings')!;
    await waitFor(() => expect(settings.open).toBe(true));
    settings.querySelector<HTMLButtonElement>('[data-column="area"] button:not(.column-handle)')!.click();
    await waitFor(() => expect(table.state?.columnLayout?.hidden).toEqual(['area']));
    settings.querySelector<HTMLElementTagNameMap['vyp-ha-button']>('[slot="footer"] vyp-ha-button')!.click();
    await waitFor(() => expect(table.state?.columnLayout?.hidden).toEqual([]));
    await waitFor(() => expect(settings.open).toBe(false));
  },
};
export const Grouped: Story = {args: {grouped: true}};
export const Selection: Story = {args: {selection: true}};
export const Compact: Story = {args: {grouped: true, narrow: true, rtl: true}};
export const Empty: Story = {args: {empty: true}};
export const Disabled: Story = {args: {disabled: true}};
