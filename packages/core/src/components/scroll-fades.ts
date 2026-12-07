import {css} from 'lit';

export const scrollFadeThreshold = 4;

export const scrollFadeStyles = css`
  .fade-top, .fade-bottom {
    position: absolute; inset-inline: 0; height: var(--ha-space-2, 8px); pointer-events: none; opacity: 0;
    background: linear-gradient(to bottom, var(--ha-color-shadow-scrollable-fade, #00000014), transparent);
    transition: opacity var(--vyp-ha-motion-duration, 180ms) ease-in-out;
  }
  .fade-top {inset-block-start: 0;}
  .fade-bottom {inset-block-end: 0; transform: rotate(180deg);}
  .scroll-fades[data-top] > .fade-top, .scroll-fades[data-bottom] > .fade-bottom {opacity: 1;}
  @media (prefers-reduced-motion: reduce) {.fade-top, .fade-bottom {transition: none;}}
`;

export function updateScrollFades(scroller: HTMLElement): void {
  const wrapper = scroller.parentElement!;
  const offset = Number.parseFloat(getComputedStyle(scroller).getPropertyValue('--safe-area-inset-bottom')) || 0;
  wrapper.toggleAttribute('data-top', scroller.scrollTop > scrollFadeThreshold);
  wrapper.toggleAttribute('data-bottom', scroller.scrollHeight - scroller.clientHeight > scroller.scrollTop + offset + scrollFadeThreshold);
}
