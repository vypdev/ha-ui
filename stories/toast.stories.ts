import type {Meta,StoryObj} from '@storybook/web-components-vite';
import {expect, userEvent, waitFor} from 'storybook/test';
import {initialArgs,renderExample,type ToastArgs} from './toast.example.js';

async function waitForToastPaint(host: HTMLElementTagNameMap['vyp-ha-toast']) {
  await host.updateComplete;
  const surface=host.shadowRoot!.querySelector<HTMLElement>('[part=toast]')!;
  await waitFor(()=>expect(getComputedStyle(surface).opacity).toBe('1'));
}

const meta = {title:'Feedback/Toast',component:'vyp-ha-toast',tags:['autodocs'],args:initialArgs,render:renderExample,
  play:({canvasElement})=>waitForToastPaint(canvasElement.querySelector('vyp-ha-toast')!),
} satisfies Meta<ToastArgs>;
export default meta;
type Story = StoryObj<ToastArgs>;

export const Inline: Story = {};
export const Viewport: Story = {args:{placement:'viewport'}};
export const Recovery: Story = {
  args:{failed:true},
  play:async({canvasElement,globals})=>{
    const host=canvasElement.querySelector('vyp-ha-toast')!;
    const spanish=globals.locale==='es';
    await host.updateComplete;
    await expect(host.shadowRoot!.querySelector('[role=alert]')!.textContent).toBe(spanish?'No se pudo actualizar la integración.':'Could not refresh the integration.');
    await userEvent.click(host.shadowRoot!.querySelector<HTMLButtonElement>('[part=action]')!);
    await waitFor(()=>expect(host.shadowRoot!.querySelector('[role=status]')!.textContent).toBe(spanish?'Ajustes guardados.':'Settings saved.'));
    await waitForToastPaint(host);
  },
};
export const Dismissal: Story = {
  play:async({canvasElement})=>{
    const host=canvasElement.querySelector('vyp-ha-toast')!;
    await host.updateComplete;
    await userEvent.click(host.shadowRoot!.querySelector<HTMLButtonElement>('[part=dismiss]')!);
    await waitFor(()=>expect(host.state!.open).toBe(false));
    await userEvent.click(canvasElement.querySelector('vyp-ha-button')!.shadowRoot!.querySelector('button')!);
    await waitFor(()=>expect(host.state!.open).toBe(true));
    await waitForToastPaint(host);
  },
};
