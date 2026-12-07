import test from 'node:test';
import assert from 'node:assert/strict';
import { lazyFeature } from '../../src/app/lazyFeature.ts';
import { summarizeSamples } from '../browser/navigation-performance.mjs';
import { visiblePage } from '../../src/routes/location.ts';
import { routePrivate, routePublic } from '../../src/config/routes.config.ts';

test('lazy feature shares one load promise without eager import',async()=>{
    let calls=0;
    const module={default:()=>null};
    const feature=lazyFeature(async()=>{calls++;return module});
    assert.equal(calls,0);
    const pending=feature.load();
    assert.equal(feature.load(),pending);
    assert.equal(await pending,module);
    assert.equal(feature.load(),pending);
    assert.equal(calls,1);
});
test('rejected lazy load stays one promise for explicit failure recovery',async()=>{
    let calls=0;
    const feature=lazyFeature(async()=>{calls++;throw Error('chunk_failure')});
    const pending=feature.load();
    await assert.rejects(pending,/chunk_failure/);
    assert.equal(feature.load(),pending);
    assert.equal(calls,1);
});
test('unconfirmed private destination requires restoration module',()=>{
    assert.equal(visiblePage(routePrivate.teamProfile.id,false),routePublic.loading.id);
    assert.equal(visiblePage(routePrivate.teamProfile.id,true),routePrivate.teamProfile.id);
});
test('lab sample summary uses nearest-rank percentiles and rejects empty data',()=>{
    assert.deepEqual(summarizeSamples([20,5,10,15]),{min:5,p50:10,p95:20,max:20});
    assert.throws(()=>summarizeSamples([]),/invalid_performance_samples/);
    assert.throws(()=>summarizeSamples([NaN]),/invalid_performance_samples/);
});
