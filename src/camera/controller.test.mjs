import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCameraController} from './connect-example.mjs';
const candidate={card_id:'b-1',poi_id:'place:p-1',building_serial:1,mapping_status:'confirmed'};
function setup(){
 const log={prepare:0,cancel:0,dispose:0,opened:[],shown:[],errors:[]};
 const camera={async prepare(){log.prepare++;},async recognize(){return {candidates:[candidate]};},cancelPending(){log.cancel++;},async dispose(){log.dispose++;}};
 const feature=createCameraController(camera,{onCandidates:c=>log.shown.push(c),onOpenBuilding:c=>log.opened.push(c),onError:(...e)=>log.errors.push(e)});
 return {feature,log,camera};
}
test('result selection routes confirmed IDs and rejects copied or stale candidates',async()=>{
 const {feature,log}=setup();await feature.selectPhoto(new Blob(['a']));feature.choose({...candidate});assert.equal(log.opened.length,0);
 feature.choose(candidate);assert.deepEqual(log.opened,[{cardId:'b-1',poiId:'place:p-1',serial:1}]);feature.leave();feature.choose(candidate);assert.equal(log.opened.length,1);
});
test('leave and reenter preserve session; destroy explicitly releases',async()=>{
 const {feature,log}=setup();await feature.enter();feature.leave();await feature.enter();assert.equal(log.dispose,0);assert.equal(log.cancel,1);await feature.destroy();assert.equal(log.dispose,1);
});
test('late photo result cannot reappear after leaving',async()=>{
 const {feature,log,camera}=setup();let resolve;camera.recognize=()=>new Promise(r=>resolve=r);const task=feature.selectPhoto(new Blob(['a']));feature.leave();resolve({candidates:[candidate]});await task;assert.ok(log.shown.every(c=>c.length===0));
});
test('preparation failure notifies UI and can be retried',async()=>{
 const {feature,log,camera}=setup();camera.prepare=async()=>{throw Object.assign(Error('offline'),{code:'DOWNLOAD_FAILED'});};await feature.enter();assert.equal(log.errors[0][0],'DOWNLOAD_FAILED');camera.prepare=async()=>{};await feature.enter();
});
