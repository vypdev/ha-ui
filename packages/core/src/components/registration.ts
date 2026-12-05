import {componentCohort} from '../cohort.js';

/** Cooperative compatibility metadata; this is not an isolation/security boundary. */
export const componentCohortKey=Symbol.for('@vypdev/ha-ui/component-cohort/v1');

/** Attach immutable own metadata without reading the DOM or registering a tag. */
export function markComponent(element:CustomElementConstructor,tag:string):void{
 Object.defineProperty(element,componentCohortKey,{value:Object.freeze({...componentCohort,tag})});
}

export class ComponentRegistrationError extends Error {
 readonly code='incompatible_component_cohort';
 constructor(tag:string){super(tag+' registration conflict; load one compatible ha-ui component cohort');this.name='ComponentRegistrationError';}
}

function compatible(element:CustomElementConstructor,tag:string):boolean{
 try{
  const value:unknown=Object.getOwnPropertyDescriptor(element,componentCohortKey)?.value;
  if(typeof value!=='object'||value===null)return false;
  const metadata=Object.getOwnPropertyDescriptors(value);
  const version:unknown=metadata.version?.value;
  return metadata.protocol?.value===componentCohort.protocol&&metadata.fingerprint?.value===componentCohort.fingerprint
   &&metadata.tag?.value===tag&&typeof version==='string'&&version.length>0&&version.length<=64;
 }catch{return false;}
}

/**
 * Return the registry's canonical constructor. Independent compatible bundles
 * bind to that definition instead of replacing it or comparing class identity.
 * Dependencies are registered only after the existing definition is validated.
 */
export function registerComponent<T extends CustomElementConstructor>(registry:CustomElementRegistry|undefined,tag:string,element:T,browserMessage:string,dependencies?:()=>void):T{
 if(registry===undefined||typeof document==='undefined')throw new Error(browserMessage);
 const current=registry.get(tag);
 if(!compatible(element,tag)||current!==undefined&&!compatible(current,tag))throw new ComponentRegistrationError(tag);
 dependencies?.();
 if(current!==undefined)return current as T;
 registry.define(tag,element);
 return element;
}
