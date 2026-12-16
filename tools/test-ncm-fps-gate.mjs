import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateFpsGate} from './verify-ncm-fps.mjs';
function report({fps=50,p95=20,stream=48}={}){
 const v=(fps,p95,stream)=>({trace:{drawFPS:fps,swapFPS:fps,drawGap:{p95Ms:p95},seconds:4,drawFrames:fps*4},stream:{changedPayloadFPS:stream}});
 return {assetHashes:{incumbent:'a',proposed:'b'},configs:{test:{incumbent:v(50,20,48),proposed:v(fps,p95,stream)}}};
}
const options={configs:['test']};
test('equal or faster frame delivery passes',()=>{assert.equal(evaluateFpsGate([report(),report({fps:53,p95:18})],options).pass,true)});
test('throughput regression rejects despite unchanged screenshot latency',()=>{assert.equal(evaluateFpsGate([report({fps:42})],options).pass,false)});
test('p95 jank regression rejects despite faster average',()=>{assert.equal(evaluateFpsGate([report({fps:56,p95:25})],options).pass,false)});
test('visual delivery regression rejects',()=>{assert.equal(evaluateFpsGate([report({stream:40})],options).pass,false)});
test('missing or mismatched evidence fails closed',()=>{assert.throws(()=>evaluateFpsGate([],options));const a=report(),b=report();b.assetHashes.proposed='c';assert.throws(()=>evaluateFpsGate([a,b],options),/mismatched/);delete a.configs.test.proposed.stream;assert.throws(()=>evaluateFpsGate([a],options),/missing/)});
