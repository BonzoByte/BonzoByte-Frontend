const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const ts=require('typescript'), Module=require('node:module');
const file=path.resolve(__dirname,'../src/app/core/helpers/player-name-history.ts');
const mod=new Module(file,module);mod.filename=file;mod.paths=module.paths;
mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,file);
const {matchNames,detailNames,formerNames,indexSpelling,profileSpelling}=mod.exports;
const p={playerTPId:714790,playerName:'Kalyakina Maria'};
const maria=Object.freeze({p01:p.playerTPId,p02:p.playerName});
const old=Object.freeze({player1TPId:748324,player1Name:'Patil Sonal Paygonda',player2TPId:p.playerTPId,player2Name:p.playerName,player2Label:p.playerName+' [4] (RUS)',dateTime:'2026-12-03T07:00:00',isFinished:true,probability:0.8357005968479929,result:'2:1'});
assert.equal(matchNames(old),old);
for(const dateTime of [null,undefined,'garbage']){const m={...old,dateTime};assert.equal(matchNames(m),m);}
for(const x of [{player2TPId:123},{player2Name:'An unrelated person'}]){const m={...old,dateTime:'2026-12-04',...x};assert.equal(matchNames(m),m);}
const match=Object.freeze({...old,dateTime:'2026-12-04T07:00:00'}),now=matchNames(match);
assert.deepEqual(now,{...match,player2Name:'Pankratova Maria',player2Label:'Pankratova Maria [4] (RUS)'});
const details={m003:match.dateTime,m004:748324,m005:714790,p1:{p01:748324,p02:old.player1Name},p2:maria};
assert.equal(detailNames(details).p2.p02,'Pankratova Maria');assert.equal(detailNames({...details,m005:1}).p2,maria);
assert.equal(detailNames({...details,m003:old.dateTime}).p2,maria);
assert.deepEqual(formerNames(714790,indexSpelling(p).playerName),[p.playerName]);assert.deepEqual(formerNames(123,p.playerName),[]);
assert.deepEqual(profileSpelling({d001:p.playerTPId,d002:p.playerName}),{d001:p.playerTPId,d002:'Pankratova Maria'});
for(const l of fs.readdirSync(path.resolve(__dirname,'../src/assets/i18n')).filter(x=>x.endsWith('.json')))
 assert.ok(JSON.parse(fs.readFileSync(path.resolve(__dirname,'../src/assets/i18n',l),'utf8').replace(/^\uFEFF/,'')).details.earlierNames,l);
console.log('PASS: ID-bound names, match-date cutoff, historical spelling, preserved picks/results, former names and translated label.');
