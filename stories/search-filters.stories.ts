import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {expect, waitFor} from 'storybook/test';
import {initialArgs, renderExample, type SearchFiltersArgs} from './search-filters.example.js';
import {catalogSettings} from './catalog-state.js';

const meta = {
  title: 'Tables/Search and filters', component: 'vyp-ha-search-filters', tags: ['autodocs'],
  args: initialArgs, render: renderExample,
} satisfies Meta<SearchFiltersArgs>;
export default meta;
type Story = StoryObj<SearchFiltersArgs>;

export const Default: Story = {};
export const Active: Story = {args: {active: true}};
export const Open: Story = {args: {active: true, open: true, rtl: true}};
export const Empty: Story = {args: {phase: 'empty'}};
export const Loading: Story = {args: {phase: 'loading'}};
export const Error: Story = {args: {phase: 'error'}};
export const Interactive: Story = {
  args: {phase: 'error'},
  play: async ({canvasElement, globals}) => {
    const spanish = catalogSettings(globals).locale === 'es';
    const control = canvasElement.querySelector('vyp-ha-search-filters')!;
    const table = control.querySelector('vyp-ha-data-table')!;
    await control.updateComplete;
    const request = (detail: object) => control.dispatchEvent(new CustomEvent('ha-search-filters-request', {detail}));
    request({kind: 'retry'});
    await waitFor(() => expect(control.state?.results).toEqual({phase: 'ready', count: 3}));
    request({kind: 'query', value: spanish ? 'Lámpara' : 'Lamp', reason: 'input'});
    await waitFor(() => expect(control.state?.results).toEqual({phase: 'ready', count: 1}));
    request({kind: 'filter-pane', open: true});
    request({kind: 'filter', groupId: 'area', selected: ['office']});
    await waitFor(() => expect(control.state?.results.phase).toBe('empty'));
    request({kind: 'clear-filters'});
    request({kind: 'query', value: '', reason: 'clear'});
    request({kind: 'filter-pane', open: false});
    await waitFor(() => expect(control.state?.results).toEqual({phase: 'ready', count: 3}));
    table.shadowRoot!.querySelector<HTMLButtonElement>('.sort')!.click();
    await waitFor(() => expect(table.state?.sort?.direction).toBe('ascending'));
    table.shadowRoot!.querySelector<HTMLButtonElement>('.row-command')!.click();
    await waitFor(() => expect(canvasElement.querySelector('output')).toHaveTextContent(spanish ? 'Lámpara' : 'Fan'));
    table.dispatchEvent(new CustomEvent('ha-data-table-request', {detail: {kind: 'open-row', rowId: 'missing'}}));
    await waitFor(() => expect(canvasElement.querySelector('output')).toBeNull());
    request({kind: 'action', actionId: 'add'});
    await waitFor(() => expect(canvasElement.querySelector('output')).toHaveTextContent(spanish ? 'Añadir dispositivo' : 'Add device'));
  },
};
