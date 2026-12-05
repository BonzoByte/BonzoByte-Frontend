import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, defer, map, Observable, of, switchMap, timeout } from 'rxjs';
import brotliDecompress from 'brotli/decompress';
import { environment } from '@env/environment';
import { decodeArchiveJson } from '../helpers/decode-archive-json';
import { sourceCalendarDate } from '../i18n/regional-format';
import type { PlayerIndex } from '../models/tennis.model';
import { AuthService } from './auth.service';
import { StaticArchivesService } from './static-archives.service';

type PlayerRating = Pick<PlayerIndex,'playerTPId'|'tournamentTypeId'|'peakTsMean'|'currentTsMean'>;
export type PlayerWitnessKind = 'peak'|'latest';
export interface PlayerPeakWitness {
  matchId:number; matchTPId:number; dateTime:string;
  player1Name:string; player2Name:string; opponentName:string;
  ratingChange?: {before:number; after:number};
}
type Point = {tp:number; day:string};
type Row = Record<string,unknown>;
const object=(v:unknown):v is Row=>v!==null && typeof v==='object' && !Array.isArray(v);
const id=(v:unknown):v is number=>typeof v==='number' && Number.isSafeInteger(v) && v>0;
const name=(v:unknown):v is string=>typeof v==='string' && !!v.trim() && v.length<=240 && !/[<>\p{Cc}\p{Cf}]/u.test(v);
const digest=(v:unknown):v is string=>typeof v==='string' && /^[a-f0-9]{64}$/.test(v);
const retry=():never=>{throw new Error('PEAK_SOURCE_CHANGED_OR_UNAVAILABLE');};

/** Global Match means from this fixture, for the same player and side as the public membership. */
export function withRatingChange(w:PlayerPeakWitness, player:PlayerRating, member:unknown, detail:unknown):PlayerPeakWitness {
  if (!object(member)||!object(detail)||!object(detail['q'])||detail['q']['MatchId']!==w.matchId||
      detail['m001']!==w.matchTPId||detail['m656']!==true||detail['m002']!==member['l32']||
      detail['m004']!==member['l13']||detail['m005']!==member['l20']||
      typeof detail['m003']!=='string'||sourceCalendarDate(detail['m003'])!==sourceCalendarDate(w.dateTime)) return w;
  const left=player.playerTPId===detail['m004'];
  if (!left && player.playerTPId!==detail['m005']) return w;
  const before=detail[left?'m027':'m029'], after=detail[left?'m023':'m025'];
  if (typeof before!=='number'||typeof after!=='number'||!Number.isFinite(before)||!Number.isFinite(after)||
      !Number.isFinite(after-before)||after!==player.currentTsMean) return w;
  return {...w,ratingChange:{before,after}};
}

/** Global Match POST points include explicit publication holds. Never choose a lesser available point. */
export function exactPeakPoints(player:PlayerRating,history:unknown):Point[] {
  if (!object(history)||history['p']!==player.playerTPId||!object(history['s'])) return [];
  const series=history['s']['M_ALL'], peak=player.peakTsMean;
  if (!Array.isArray(series)||typeof peak!=='number'||!Number.isFinite(peak)) return [];
  const exact=new Map<number,string>(), ambiguous=new Set<number>();
  for (const p of series) {
    if (!object(p)||typeof p['t']!=='number'||!Number.isFinite(p['t'])||p['t']>peak) return [];
    if (p['t']!==peak) continue;
    if (!id(p['m']))continue;
    const day=typeof p['d']==='string'?sourceCalendarDate(p['d']):null;
    if (!day || exact.has(p['m']) && day!==exact.get(p['m']))ambiguous.add(p['m']);
    else exact.set(p['m'],day);
  }
  for(const p of series)if(exact.has(p.m)&&p.t!==peak)ambiguous.add(p.m);
  return [...exact].filter(([tp])=>!ambiguous.has(tp)).map(([tp,day])=>({tp,day})).sort((a,b)=>a.tp-b.tp);
}

/** Latest is positional. Never sort the history or search backwards for a matching/public score. */
function latestPoint(player:PlayerRating,history:unknown,expectedCount:unknown):Point[] {
  if (!object(history)||history['p']!==player.playerTPId||!object(history['s'])||!id(expectedCount)) return [];
  const series=history['s']['M_ALL'];
  if (!Array.isArray(series)||series.length!==expectedCount) return [];
  const last:unknown=series[series.length-1];
  if (!object(last)||!id(last['m'])||!Number.isFinite(player.currentTsMean)||last['t']!==player.currentTsMean||
      typeof last['d']!=='string') return [];
  const day=sourceCalendarDate(last['d']);
  if (!day) return [];
  // A contradictory claim on this exact TP makes the terminal identity ambiguous.
  for (const p of series) {
    if (object(p)&&p['m']===last['m']&&(p['d']!==last['d']||p['t']!==last['t'])) return [];
  }
  return [{tp:last['m'],day}];
}

/** Verify the supplied candidates against public membership. Latest supplies at most one. */
export function joinPeak(player:PlayerRating,points:readonly Point[],members:unknown):PlayerPeakWitness|null {
  if (!Array.isArray(members)) return null;
  const byTP=new Map<number,Row[]>(),owner=new Map<number,unknown>();
  const wanted=new Set(points.map(p=>p.tp));
  for(const r of members){
    if(!object(r))continue;
    const tp=r['l01'],mid=r['l44'];
    if(id(tp)&&wanted.has(tp)){const rows=byTP.get(tp)??[];rows.push(r);byTP.set(tp,rows);}
    if(id(mid))owner.set(mid,owner.has(mid)&&owner.get(mid)!==tp?null:tp);
  }
  // Skip unavailable/ambiguous winners, not unrelated career rows or other exact ties.
  // A TP repeated verbatim is one identity. Contradictory visibility/eligibility is not a proof.
  const fields=['l01','l02','l03','l10','l13','l14','l20','l21','l32','l38','l40','l44','locked'];
  for(const {tp,day} of points){
    const rows=byTP.get(tp),r=rows?.[0];
    if(!r||!rows?.every(other=>fields.every(k=>r[k]===other[k])))continue;
    const a=r['l13'],b=r['l20'],first=r['l14'],second=r['l21'],dt=r['l02'],mid=r['l44'];
    const tour=player.tournamentTypeId===1?'ATP':player.tournamentTypeId===2?'WTA':null;
    if(!tour||typeof r['l10']!=='string'||r['l10'].trim().toUpperCase()!==tour||
       !id(a)||!id(b)||a===b||(a!==player.playerTPId&&b!==player.playerTPId)||!id(r['l32'])||
       typeof dt!=='string'||sourceCalendarDate(dt)!==day||!name(first)||!name(second))continue;
    if(r['l03']!==true||r['locked']!=null&&r['locked']!==false||r['l40']!==true||
       r['l38']!=null && r['l38']!=='Validated' && r['l38']!=='Incomplete')continue;
    if(!id(mid)||owner.get(mid)!==tp)continue;
    return {matchId:mid,matchTPId:tp,dateTime:dt,player1Name:first,player2Name:second,opponentName:a===player.playerTPId?second:first};
  }
  return null;
}

@Injectable({providedIn:'root'})
export class PlayerPeakWitnessService {
  constructor(private http:HttpClient,private archives:StaticArchivesService,private auth:AuthService){}
  resolve(player:PlayerRating,kind:PlayerWitnessKind='peak'):Observable<PlayerPeakWitness|null>{
    return defer(()=>{
      const field=kind==='latest'?'currentTsMean':'peakTsMean';
      if(!player||!id(player.playerTPId)||![1,2].includes(player.tournamentTypeId??0)||
         (kind!=='peak'&&kind!=='latest')||!Number.isFinite(player[field])||environment.archivesMode!=='api')return of(null);
      const source=this.archives.playerRatingIndexSource(player,field);
      if(!source||!digest(source.version))return retry();
      const {version,ratingHistoryMatches}=source;
      if(kind==='latest'&&!id(ratingHistoryMatches))return of(null);
      const user=this.auth.getUser(),base=environment.apiBase;
      // Re-read the tiny pointer: a newer Rally head can legitimately carry the same player index.
      // No cached list or alternative unguarded endpoint on an error, and no credentials in URLs.
      return this.http.get<{players?:{version?:string;url?:string}}>(base+'/players/manifest',{observe:'response',headers:{'Cache-Control':'no-cache'}}).pipe(
        timeout(20000),switchMap(res=>{
          const release=res.headers.get('X-BB-Release'),ptr=res.body?.players;
          if(!digest(release)||ptr?.version!==version||ptr.url!=='players.rally.'+version.slice(0,16)+'.br')return retry();
          const read=(kind:string)=>this.http.get(base+'/players/'+kind+'/'+player.playerTPId,{responseType:'arraybuffer',observe:'response'}).pipe(
            timeout(20000),map(r=>{
              if(r.headers.get('X-BB-Release')!==release||!r.body||user!==this.auth.getUser())return retry();
              return decodeArchiveJson<unknown>(r.body,brotliDecompress);
            }));
          return read('ts').pipe(switchMap(raw=>{
            const exact=kind==='latest'?latestPoint(player,raw,ratingHistoryMatches):exactPeakPoints(player,raw);
            if(!exact.length)return of(null);
            return read('matches').pipe(switchMap(rows=>{
              const w=joinPeak(player,exact,rows);
              if (!w || kind!=='latest') return of(w);
              const member=(rows as unknown[]).find(row=>object(row)&&row['l01']===w.matchTPId);
              // Only this already verified, public fixture may supply its PRE value.
              // A missing snapshot doesn't invalidate the opponent/link proven above.
              return this.http.get(base+'/match-details/'+w.matchTPId,{responseType:'arraybuffer',observe:'response'}).pipe(
                timeout(10000),catchError((err:unknown)=>{
                  if (user!==this.auth.getUser() || err instanceof HttpErrorResponse && [401,403].includes(err.status)) return retry();
                  return of(null);
                }),map(r=>{
                  if (user!==this.auth.getUser() || r && r.headers.get('X-BB-Release')!==release) return retry();
                  if (!r?.body) return w;
                  return withRatingChange(w,player,member,decodeArchiveJson<unknown>(r.body,brotliDecompress));
                }));
            }));
          }));
        })
      );
    });
  }
}
