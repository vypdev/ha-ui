import {afterEach,expect,test} from 'vitest';
import {page} from 'vitest/browser';
import {progressState,type ProgressState} from '../../packages/core/src/progress-contracts.js';
import {registerProgress} from '../../packages/core/src/components/progress.js';
export interface ProgressOptions{state:ProgressState;lang:string;visible:boolean;}
type Mount={update(patch:Partial<ProgressOptions>):Promise<void>;unmount():Promise<void>;};
export function progressAdapterCases(mount:(target:HTMLElement,initial:ProgressOptions)=>Promise<Mount>):void{
 afterEach(()=>document.body.replaceChildren());
 test('the actual binding updates unknown, localized known and remounted progress through the shared renderer',async()=>{
  registerProgress();const target=document.createElement('main');target.dataset.testid='progress-app';document.body.append(target);const app=await mount(target,{state:progressState({label:'Preparing'}),lang:'en',visible:true});
  try{
   const scope=page.getByTestId('progress-app');await expect.element(scope.getByRole('progressbar',{name:'Preparing'})).toBeVisible();const host=target.querySelector('vyp-ha-progress')!;expect(host.hasAttribute('state')).toBe(false);expect(host.shadowRoot!.querySelector('[role=progressbar]')!.hasAttribute('aria-valuenow')).toBe(false);
   await app.update({state:progressState({label:'Descargando',value:75,max:200,valueText:'37,5 %',loading:true}),lang:'es'});const bar=scope.getByRole('progressbar',{name:'Descargando'});await expect.element(bar).toHaveAttribute('aria-valuenow','75');await expect.element(bar).toHaveAttribute('aria-valuemax','200');await expect.element(bar).toHaveAttribute('aria-valuetext','37,5 %');expect(target.querySelector('vyp-ha-progress')).toBe(host);expect(host.lang).toBe('es');
   await app.update({visible:false});await expect.element(bar).not.toBeInTheDocument();expect(host.isConnected).toBe(false);await app.update({visible:true,state:progressState({label:'Completado',value:200,max:200})});await expect.element(scope.getByRole('progressbar',{name:'Completado'})).toHaveAttribute('aria-valuenow','200');
  }finally{await app.unmount();}
  expect(target.querySelector('vyp-ha-progress')).toBeNull();
 });
}
