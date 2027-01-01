import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,load,save,toBackup,fromBackup} from '../js/store.js';
const mem=(o={})=>({o,getItem:k=>o[k]??null,setItem(k,v){o[k]=String(v)},removeItem(k){delete o[k]}});
const good=()=>({...fresh(),me:{h:180,w:85,a:35,sex:'m',exp:1,days:'3',len:60,hurt:[],kg:{}},sessions:[{key:'A',t:1,end:2,items:[{ex:'row',n:3,sets:[[50,10]]}]}]});
test('round trip',()=>{const m=mem();assert.equal(save(m,good()),true);assert.deepEqual(load(m).state,good());assert.equal(load(mem()).problem,null)});
test('damaged data is kept aside and reported',()=>{const m=mem({gym:'{"v":1,"sess'});const r=load(m);assert.equal(r.problem,'damaged');assert.equal(m.o['gym.damaged'],'{"v":1,"sess');assert.deepEqual(r.state.sessions,[])});
test('a later damaged copy never replaces the first',()=>{const m=mem({gym:'bad2','gym.damaged':'bad1'});load(m);assert.equal(m.o['gym.damaged'],'bad1');assert.ok(Object.values(m.o).includes('bad2'))});
test('data from a newer version is refused and left alone',()=>{const raw=JSON.stringify({...good(),v:99});const m=mem({gym:raw});assert.equal(load(m).problem,'newer');assert.equal(save(m,good()),false);assert.equal(m.o.gym,raw)});
test('a full phone reports failure',()=>{const m=mem();m.setItem=()=>{throw new Error('quota')};assert.equal(save(m,good()),false)});
test('backup restores everything',()=>assert.deepEqual(fromBackup(toBackup(good())),good()));
test('other files are refused in plain words',()=>{for(const x of ['','hello','[]','null','{"a":1}',JSON.stringify({app:'gym-app',state:{v:99}})])assert.throws(()=>fromBackup(x),/backup|newer/i,x)});
test('backups with impossible numbers are refused',()=>{for(const set of [[null,10],[50,-1],['50',10],[50,1e9],[50]]){const s=good();s.sessions[0].items[0].sets=[set];assert.throws(()=>fromBackup(toBackup(s)),/backup/i,JSON.stringify(set))}
 const s=good();s.sessions[0].items[0].ex='__proto__';assert.throws(()=>fromBackup(toBackup(s)));const q=good();q.me.w=-5;assert.throws(()=>fromBackup(toBackup(q)))});
test('backups with unknown choices are refused',()=>{for(const bad of [{sex:'x'},{sex:undefined},{exp:7},{len:0},{len:'60'},{hurt:['Nose']},{kg:null},{kg:{row:'50'}},{kg:{nope:50}},{days:'9'}]){const s=good();Object.assign(s.me,bad);assert.throws(()=>fromBackup(toBackup(s)),/damaged/,JSON.stringify(bad))}
 const s=good();s.own=[{n:'Run 5k',done:'yes'}];assert.throws(()=>fromBackup(toBackup(s)),/damaged/)});
