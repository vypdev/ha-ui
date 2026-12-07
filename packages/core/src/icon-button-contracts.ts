import {buttonState,type ButtonState} from './button-contracts.js';
/** A named icon command; its shared button geometry is fixed by the icon family. */
export interface IconButtonState extends ButtonState {readonly variant:'plain';readonly size:'large';readonly iconOnly:true;}
export class IconButtonInputError extends Error {readonly code='invalid_icon_button';constructor(){super('invalid_icon_button');this.name='IconButtonInputError';}}
export function iconButtonState(raw:unknown):IconButtonState{
 const keys=['label','loading','loadingLabel','pressed','expanded','controlsId','variant','size','iconOnly'];
 if(typeof raw!=='object'||raw===null||Array.isArray(raw)||!Object.hasOwn(raw,'label')||Reflect.ownKeys(raw).some(key=>typeof key!=='string'||!keys.includes(key)))throw new IconButtonInputError();
 const source=raw as Record<string,unknown>;
 if(source.variant!==undefined&&source.variant!=='plain'||source.size!==undefined&&source.size!=='large'||source.iconOnly!==undefined&&source.iconOnly!==true)throw new IconButtonInputError();
 try{return buttonState({...source,variant:'plain',size:'large',iconOnly:true}) as IconButtonState;}catch{throw new IconButtonInputError();}
}
