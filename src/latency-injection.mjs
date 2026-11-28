// Test-only deterministic pre-execution worker delay; never changes durable semantics.
export function injectedDelay(profile,seq){if(!Number.isSafeInteger(seq)||seq<1)throw Error('sequence');switch(profile){case 'none':return 0;case 'steady':return 8;case 'burst':return seq%5===0?80:2;default:throw Error('latency profile');}}
// Exogenous periodic stall windows; independent of physical request ordinal.
export function timelineDelay(elapsed){if(!Number.isFinite(elapsed))throw Error('trace time');const phase=Math.max(0,elapsed)%500;return phase>=200&&phase<280?280-phase:0;}
