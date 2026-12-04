import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PlayerPeakWitnessService, PlayerPeakWitness, exactPeakPoints, joinPeak } from './player-peak-witness.service';
import { StaticArchivesService } from './static-archives.service';
import { AuthService } from './auth.service';
import { PlayerTsHistoryRaw } from '../models/player-details.model';

const player={playerTPId:621848,tournamentTypeId:1,peakTsMean:41.55751207724965};
const tp=827209865, mid=1858796, dt='2026-05-26T20:15:00',day=dt.slice(0,10);
const row=(n=tp,canonical=mid)=>({l01:n,l44:canonical,l32:239675,l02:dt,l10:'ATP',l03:true,
  l13:player.playerTPId,l14:'Sinner Jannik',l20:621858,l21:'Tabur Clement',l38:'Validated',l40:true});
const point=(m=tp,t=player.peakTsMean)=>({m,t,d:dt,s:1});
const series=(...points:ReturnType<typeof point>[]):PlayerTsHistoryRaw=>({p:player.playerTPId,s:{M_ALL:points}});
const buffer=(obj:unknown)=>new TextEncoder().encode(JSON.stringify(obj)).buffer;
const exact=[{tp,day}];

describe('Player Peak: exact POST global Match/public admission',()=>{
  it('ignores a lower rating with the same displayed value and every other TS series',()=>{
    const p={...player,peakTsMean:33.1843266327327},lower=33.17570455540926;
    expect(lower.toFixed(2)).toBe(p.peakTsMean.toFixed(2));
    const history=series(point(1,lower),point(8,p.peakTsMean));
    history.s.M_S1=[point(3,55)];history.s.SM_ALL=[point(4,p.peakTsMean)];
    expect(exactPeakPoints(p,history)).toEqual([{tp:8,day}]);
    expect(exactPeakPoints(p,{...history,p:401356})).toEqual([]);
    expect(exactPeakPoints(p,series(point(1,lower)))).toEqual([]);
    expect(exactPeakPoints(p,series(point(8,p.peakTsMean),point(7,40)))).toEqual([]);
  });
  it('handles a P2 loss, returns only the internal link ID and derives the opponent from the proven side',()=>{
    const r={...row(),l13:77,l14:'Opponent',l20:player.playerTPId,l21:'Player alias',l27:'2:0'};
    expect(joinPeak(player,exact,[r])).toEqual({matchId:mid,matchTPId:tp,dateTime:dt,player1Name:'Opponent',
      player2Name:'Player alias',opponentName:'Opponent'});
    expect(joinPeak({...player,tournamentTypeId:2},exact,[{...r,l10:'WTA'}])?.matchId).toBe(mid);
    for (const change of [{l10:'WTA'},{l13:player.playerTPId},{l20:17},{l03:false},{locked:true},
      {l40:false},{l38:'Quarantined'},{l44:null},{l32:0},{l44:1.2},{l02:'2026-05-27'},{l21:'  '}]){
      expect(joinPeak(player,exact,[{...r,...change}])).withContext(JSON.stringify(change)).toBeNull();
    }
  });
  it('allows another eligible exact tie, never a next-best match, irrespective of archive order',()=>{
    const points=exactPeakPoints(player,series(point(tp+2),point(tp),point(tp+1),point(tp-1,39)));
    const eligible=row(tp+1,mid+1),higherTP=row(tp+2,mid+2),weaker=row(tp-1,mid-1);
    for(const unavailable of [[],[{...row(),l44:null}],[{...row(),locked:true}],[{...row(),l03:false}],[{...row(),l40:false}]]){
      for (const rows of [[higherTP,eligible,...unavailable,weaker],[weaker,...unavailable,eligible,higherTP]])
        expect(joinPeak(player,points,rows)?.matchId).toBe(mid+1);
      expect(joinPeak(player,points,[...unavailable,weaker])).toBeNull();
    }
  });
  it('tolerates unrelated duplicates but never guesses when a winning TP or canonical ID is ambiguous',()=>{
    expect(joinPeak(player,exact,[row(1,2),row(3,2),row(1,4),row(),row()])?.matchId).toBe(mid);
    expect(joinPeak(player,exact,[row(),row(tp,mid+1)])).toBeNull();
    expect(joinPeak(player,exact,[row(),row(tp+1,mid)])).toBeNull();
    expect(joinPeak(player,exact,[row(),{...row(),locked:true}])).toBeNull();
    expect(exactPeakPoints(player,series(point(1,13),point(1,14),point(),point()))).toEqual(exact);
    expect(exactPeakPoints(player,series(point(),point(tp,39),point(tp+1)))).toEqual([{tp:tp+1,day}]);
  });
});

describe('PlayerPeakWitnessService: lazy, release-bound public requests',()=>{
  const version='a'.repeat(64),old='b'.repeat(64),current='c'.repeat(64),root='/api/archives/players';
  let svc:PlayerPeakWitnessService,http:HttpTestingController,user:object|null;
  const ptr=(ver=version)=>({players:{version:ver,url:'players.rally.'+ver.slice(0,16)+'.br'}});
  const headers=(stamp=current)=>({'X-BB-Release':stamp});
  beforeEach(()=>{
    user=null;
    TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),
      {provide:StaticArchivesService,useValue:{playerPeakIndexSource:()=>version}},
      {provide:AuthService,useValue:{getUser:()=>user}}]});
    http=TestBed.inject(HttpTestingController);svc=TestBed.inject(PlayerPeakWitnessService);
  });
  afterEach(()=>http.verify());
  it('never loads a row on construction, invalid/null input, or before subscription',()=>{
    svc.resolve(player);
    for(const change of [{peakTsMean:null},{peakTsMean:NaN},{tournamentTypeId:4},{playerTPId:0}])
      svc.resolve({...player,...change}).subscribe(v=>expect(v).toBeNull());
    http.expectNone(()=>true);
  });
  it('accepts an old immutable directory with the same version; fetches only fresh TS and player membership',()=>{
    let result:PlayerPeakWitness|null|undefined;
    svc.resolve(player).subscribe(v=>result=v);
    http.expectOne(root+'/manifest').flush(ptr(),{headers:headers()});
    http.expectOne(root+'/ts/'+player.playerTPId).flush(buffer(series(point())),{headers:headers()});
    http.expectOne(root+'/matches/'+player.playerTPId).flush(buffer([row()]),{headers:headers()});
    expect(result?.matchId).toBe(mid);expect(result?.opponentName).toBe('Tabur Clement');
  });
  it('a TS-only maximum yields no detail, day scan or legacy fallback',()=>{
    let result:unknown='pending';
    svc.resolve(player).subscribe(v=>result=v);
    http.expectOne(root+'/manifest').flush(ptr(),{headers:headers()});
    http.expectOne(root+'/ts/'+player.playerTPId).flush(buffer(series(point())),{headers:headers()});
    http.expectOne(root+'/matches/'+player.playerTPId).flush(buffer([row(tp-1,mid-1)]),{headers:headers()});
    expect(result).toBeNull();http.expectNone(()=>true);
  });
  it('allows a new intent after 403/404/503, account drift, missing headers, a changed index or mixed releases',()=>{
    const err=jasmine.createSpy('retry');
    const start=()=>svc.resolve(player).subscribe({next:()=>fail('must not link or cache null'),error:err});
    for(const status of [403,404,503]){
      start();http.expectOne(root+'/manifest').flush(null,{status,statusText:'unavailable'});
    }
    start();http.expectOne(root+'/manifest').flush(ptr());
    start();http.expectOne(root+'/manifest').flush(ptr('d'.repeat(64)),{headers:headers()});
    start();http.expectOne(root+'/manifest').flush(ptr(),{headers:headers()});
    http.expectOne(root+'/ts/'+player.playerTPId).flush(buffer(series(point())),{headers:headers(old)});
    start();http.expectOne(root+'/manifest').flush(ptr(),{headers:headers()});
    http.expectOne(root+'/ts/'+player.playerTPId).flush(buffer(series(point())),{headers:headers()});
    user={};http.expectOne(root+'/matches/'+player.playerTPId).flush(buffer([row()]),{headers:headers()});
    expect(err).toHaveBeenCalledTimes(7);
    let resolved=false;svc.resolve(player).subscribe(r=>resolved=r?.matchId===mid);
    http.expectOne(root+'/manifest').flush(ptr(),{headers:headers()});
    http.expectOne(root+'/ts/'+player.playerTPId).flush(buffer(series(point())),{headers:headers()});
    http.expectOne(root+'/matches/'+player.playerTPId).flush(buffer([row()]),{headers:headers()});expect(resolved).toBeTrue();
  });
});

describe('Open player directory across Rally releases',()=>{
  it('uses the original public index version, not its old response header, and never fetches a second full index',()=>{
    TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),{provide:AuthService,useValue:{getUser:()=>null}}]});
    const http=TestBed.inject(HttpTestingController),archives=TestBed.inject(StaticArchivesService);
    const resolver=TestBed.inject(PlayerPeakWitnessService),version='e'.repeat(64),root='/api/archives/players';
    const file='players.rally.'+version.slice(0,16)+'.br',ptr={players:{version,url:file}};
    const old={'X-BB-Release':'1'.repeat(64)},fresh={'X-BB-Release':'2'.repeat(64)};
    archives.getPlayersIndex().subscribe();
    http.expectOne(root+'/manifest').flush(ptr,{headers:old});
    http.expectOne(root+'/index/'+file).flush(buffer([player]),{headers:old});
    expect(archives.playerPeakIndexSource({...player,peakTsMean:12})).toBeNull();
    let result:PlayerPeakWitness|null|undefined;
    resolver.resolve(player).subscribe(v=>result=v);
    http.expectOne(root+'/manifest').flush(ptr,{headers:fresh});
    http.expectOne(root+'/ts/'+player.playerTPId).flush(buffer(series(point())),{headers:fresh});
    http.expectOne(root+'/matches/'+player.playerTPId).flush(buffer([row()]),{headers:fresh});
    expect(result?.matchId).toBe(mid);http.verify();
  });
});
