import {afterEach, expect, it, vi} from 'vitest';
import {page} from 'vitest/browser';
import {registerSectionsView} from '../../packages/core/src/components/sections.js';
import {sectionsState, sectionsViewState} from '../../packages/core/src/sections-contracts.js';

afterEach(() => document.body.replaceChildren());

it('allows a section and view registered independently by compatible package copies to transfer a card', async () => {
  const moduleUrl = new URL('../../packages/core/src/components/sections.ts', import.meta.url);
  moduleUrl.searchParams.set('copy', 'section');
  const copy = await import(/* @vite-ignore */ moduleUrl.href) as typeof import('../../packages/core/src/components/sections.js');
  const sectionClass = copy.registerSections();
  const viewClass = registerSectionsView();
  expect(viewClass).not.toBe(copy.HaSectionsView);
  expect(sectionClass).toBe(copy.HaSections);

  const view = document.createElement('vyp-ha-sections-view');
  view.state = sectionsViewState({items:[{id:'one',transferLabel:'Add to one'},{id:'two',transferLabel:'Add to two'}]});
  const from = document.createElement('vyp-ha-sections');
  from.slot = 'one';
  from.state = sectionsState({items:[{id:'card', reorderLabel:'Move card'}]});
  const to = document.createElement('vyp-ha-sections');
  to.slot = 'two';
  view.append(from,to);
  document.body.append(view);

  const received = vi.fn<(event:HTMLElementEventMap['ha-section-card-transfer-request']) => void>();
  view.addEventListener('ha-section-card-transfer-request', received);
  await page.getByRole('button',{name:'Move card',exact:true}).click();
  await page.getByRole('button',{name:'Add to two',exact:true}).click();
  expect(received.mock.lastCall?.[0].detail).toEqual({cardId:'card',fromSectionId:'one',toSectionId:'two',beforeCardId:null});
});
