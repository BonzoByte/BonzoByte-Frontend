import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

test('one live policy reclassifies guest rows and honours an explicit server denial', async t=>{
  const b=await build({stdin:{contents:`export {watchPublicMatchAccess} from './src/app/core/helpers/public-match-access';
    export {evaluateMatchAccess} from './src/app/core/helpers/match-details-access';`,resolveDir:process.cwd()},
    bundle:true,platform:'node',format:'esm',write:false});
  const {watchPublicMatchAccess,evaluateMatchAccess}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
  let mode='public-beta', reloads=0, refresh;
  const mockFetch=t.mock.method(globalThis,'fetch',async(path,init)=>{
    assert.equal(path,'/api/match-access');assert.equal(init.credentials,'omit');assert.equal(init.cache,'no-store');
    return Response.json({schema:'bonzobyte.match-access.v1',mode});
  });
  globalThis.window={setInterval:f=>{refresh=f;},location:{reload:()=>{reloads++;}}};
  globalThis.document={hidden:false,addEventListener(){}};
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  const row={dateTime:'2026-12-05',sourceTimePrecision:'date'};
  const access=(r,u=null)=>evaluateMatchAccess(r,u,'Europe/Zagreb',Date.parse('2026-12-05T05:30:00Z'));
  assert.equal(access(row).locked,true);
  await watchPublicMatchAccess();
  for(const user of [null,{_id:'standard'},{_id:'expired',entitlements:{hasTrial:false}}]) assert.equal(access(row,user).locked,false);
  assert.equal(access({...row,locked:true}).locked,true);
  mode='standard';refresh();await new Promise(r=>setImmediate(r));
  assert.equal(access(row).locked,true); assert.equal(reloads,1);
  assert.equal(access(row,{entitlements:{isPremium:true}}).locked,false);
  mockFetch.mock.mockImplementation(async()=>{throw new Error('offline')});
  await watchPublicMatchAccess();assert.equal(access(row).locked,true);
});
