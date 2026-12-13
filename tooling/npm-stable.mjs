import {resumePublication} from './packaging.mjs';

const stableTag=/^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u;
const registry='https://registry.npmjs.org';

/** @typedef {import('./packaging.mjs').CandidateRecord} CandidateRecord */

/**
 * Publish only the reviewed stable cohort. Gateway and Domus acceptance IDs are
 * supplied separately by the protected npm environment after their own reviews.
 * @param {{record:CandidateRecord,sourceRevision:string,lockSha256:string,tag:string,
 *  gateway:string|null,domus:string|null,oidc:boolean,
 *  archives:Map<string,Uint8Array>,observe:import('./packaging.mjs').ReleasePorts['observe'],
 *  publish:import('./packaging.mjs').ReleasePorts['publish'],append:import('./packaging.mjs').ReleasePorts['append']}} input
 */
export async function publishNpmStable({record,sourceRevision,lockSha256,tag,gateway,domus,oidc,archives,observe,publish,append}){
 if(!stableTag.test(tag)||record.artifacts[0]?.version!==tag.slice(1))throw new Error('npm_release_tag_mismatch');
 return resumePublication(record,{sourceRevision,lockSha256,gateway,domus},{
  readArchive:coordinate=>archives.get(coordinate),
  authorize:async()=>oidc,
  observe,publish,append,
 });
}

/**
 * Read the public registry's current tag after publication. Checking the version
 * bytes alone cannot prove that a stable consumer will resolve this cohort.
 * @param {string} coordinate
 * @param {string} tag
 * @param {typeof fetch} request
 */
export async function observeNpmDistTag(coordinate,tag,request=fetch){
 if(tag!=='latest')throw new Error('npm_dist_tag_invalid');
 const response=await request(`${registry}/${encodeURIComponent(coordinate)}`,{
  redirect:'error',signal:AbortSignal.timeout(30_000),
 });
 if(!response.ok)throw new Error('npm_dist_tag_unavailable');
 const metadata=await response.json();
 if(metadata?.name!==coordinate||typeof metadata?.['dist-tags']?.[tag]!=='string')
  throw new Error('npm_dist_tag_unavailable');
 return metadata['dist-tags'][tag];
}
