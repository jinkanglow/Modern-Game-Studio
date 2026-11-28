import {compileEncounter} from './gameplay.mjs';
import {config,validate} from './runtime.mjs';
export function compile(project){if(!project||project.version!==1||!Array.isArray(project.profiles)||typeof project.active!=='string')throw Error('project contract');const profiles=new Map();for(const p of project.profiles){if(typeof p.id!=='string'||!p.id||profiles.has(p.id))throw Error('duplicate or invalid profile');profiles.set(p.id,validate({...p.runtime,...(p.encounter===undefined?{}:{roster:compileEncounter(project.registry,p.encounter)})}));}if(!profiles.has(project.active))throw Error('unresolved profile');return Object.freeze({...profiles.get(project.active)});}
export const defaultProject={version:1,active:'default',profiles:[{id:'default',runtime:config}]};
