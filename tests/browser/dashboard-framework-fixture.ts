import {afterEach, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';
import {registerHeading, registerStateDisplay, registerTile, registerTileFeatures, type HeadingEvent, type TileEvent} from '../../packages/core/src/components/dashboard.js';
import {headingState, stateDisplayState, tileState, type HeadingIntent, type HeadingState, type StateDisplayState,
  type TileIntent, type TileState} from '../../packages/core/src/dashboard-contracts.js';

export interface DashboardOptions {
  tile: TileState;
  heading: HeadingState;
  display: StateDisplayState;
  project: boolean;
  onTileRequest?: (event: TileEvent) => void;
  onTileIntent?: (intent: TileIntent) => void;
  onHeadingRequest?: (event: HeadingEvent) => void;
  onHeadingIntent?: (intent: HeadingIntent) => void;
}

export const initialDashboard: DashboardOptions = {
  tile: tileState({id: 'device', label: 'Tile device', actionable: true, selected: false}),
  heading: headingState({id: 'section', label: 'Heading section', actionable: true}),
  display: stateDisplayState({state: {kind: 'binary', value: true}}),
  project: false,
};

export function dashboardAdapterCases(mount: (target: HTMLElement, options: DashboardOptions) => Promise<{
  update(patch: Partial<DashboardOptions>): Promise<void>;
  unmount(): Promise<void>;
}>) {
  afterEach(() => document.body.replaceChildren());
  test('projects dashboard features and badges and maps cancelable action requests without leaking them on teardown', async () => {
    registerHeading();
    registerTile();
    registerTileFeatures();
    registerStateDisplay();
    const target = document.createElement('div');
    target.style.width = '380px';
    document.body.append(target);
    const observed = vi.fn(), accepted = vi.fn();
    const app = await mount(target, initialDashboard);
    const tile = target.querySelector('vyp-ha-tile')!, heading = target.querySelector('vyp-ha-heading')!;
    const tileAction = page.getByRole('button', {name: 'Tile device', exact: true});
    const headingAction = page.getByRole('button', {name: 'Heading section', exact: true});
    const tileDetail = {kind: 'tile', id: 'device'}, headingDetail = {kind: 'heading', id: 'section'};
    try {
      await tileAction.click();
      await headingAction.click();
      await app.update({
        project: true,
        onTileRequest: event => {observed(event.detail); event.preventDefault();},
        onHeadingRequest: event => {observed(event.detail); event.preventDefault();},
        onTileIntent: accepted, onHeadingIntent: accepted,
      });
      await expect.element(page.getByText('Inline adjustment', {exact: true})).toBeVisible();
      await expect.element(page.getByText('Feature settings', {exact: true})).toBeVisible();
      await expect.element(page.getByText('Extra settings', {exact: true})).toBeVisible();
      const featureGroup = tile.querySelector('vyp-ha-tile-features')!;
      expect(featureGroup.position).toBe('inline');
      await vi.waitFor(() => expect(featureGroup.shadowRoot!.querySelector('slot')?.hasAttribute('data-two')).toBe(true));
      await expect.element(page.getByText('Projected badge', {exact: true})).toBeVisible();
      tile.querySelector('p')!.dispatchEvent(new CustomEvent('ha-tile-request', {detail: tileDetail, bubbles: true, composed: true}));
      heading.querySelector('span')!.dispatchEvent(new CustomEvent('ha-heading-request', {detail: headingDetail, bubbles: true, composed: true}));
      await tileAction.click();
      await headingAction.click();
      expect(observed.mock.calls).toEqual([[tileDetail], [headingDetail]]);
      expect(accepted).not.toHaveBeenCalled();
      await app.update({
        onTileRequest: event => observed(event.detail), onHeadingRequest: event => observed(event.detail),
        tile: {...initialDashboard.tile, selected: true},
        heading: {...initialDashboard.heading, level: 4},
        display: stateDisplayState({locale: 'es', state: {kind: 'number', value: 12.5, unit: 'W'}}),
      });
      await expect.element(tileAction).toHaveAttribute('aria-pressed', 'true');
      await expect.element(page.getByRole('heading', {name: 'Heading section', level: 4})).toBeVisible();
      await expect.element(page.getByText('12,5 W', {exact: true})).toBeVisible();
      await tileAction.click();
      await headingAction.click();
      expect(accepted.mock.calls).toEqual([[tileDetail], [headingDetail]]);
    } finally {await app.unmount();}
    tile.dispatchEvent(new CustomEvent('ha-tile-request', {detail: tileDetail, cancelable: true}));
    heading.dispatchEvent(new CustomEvent('ha-heading-request', {detail: headingDetail, cancelable: true}));
    expect(observed).toHaveBeenCalledTimes(4);
    expect(accepted).toHaveBeenCalledTimes(2);
  });
}
