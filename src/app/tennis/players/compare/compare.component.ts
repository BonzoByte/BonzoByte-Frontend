import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { catchError, forkJoin, map, of, Subscription, throwError } from 'rxjs';
import { StaticArchivesService } from '../../../core/services/static-archives.service';
import { RegionalSettingsService } from '../../../core/services/regional-settings.service';
import type { PlayerIndex, Match } from '../../../core/models/tennis.model';
import type { PlayerTsHistoryRaw } from '../../../core/models/player-details.model';
import { compareSnapshots, comparisonName, modes, Scope, snapshot, Snapshot } from '../../../core/helpers/player-comparison';

type Packet = { history:PlayerTsHistoryRaw|null; matches:Match[] };
type Slot = { query:string; options:PlayerIndex[]; player:PlayerIndex|null; busy:boolean; failed:boolean;
  packet:Packet|null; view:Snapshot|null; sub?:Subscription };
const slot = ():Slot => ({ query:'', options:[], player:null, busy:false, failed:false, packet:null, view:null });

@Component({
  standalone:true, imports:[CommonModule, FormsModule, RouterLink, TranslateModule],
  templateUrl:'./compare.component.html', styleUrls:['./compare.component.scss']
})
export class CompareComponent implements OnInit, OnDestroy {
  constructor(private archives:StaticArchivesService, public regional:RegionalSettingsService) {}
  slots=[slot(),slot()];
  modes=modes;
  modeLabels={M:'matchDetails.match',SM:'matchDetails.setMatch',GSM:'matchDetails.gameSetMatch'};
  scope:Scope='ALL';
  before='';
  today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Zagreb'}).format(new Date());
  directoryBusy=false; directoryFailed=false;
  directory:{key:string;player:PlayerIndex}[]=[];
  directorySub?:Subscription;
  ngOnInit(){ this.loadDirectory(); }
  loadDirectory(){
    this.directoryBusy=true;this.directoryFailed=false;
    this.directorySub?.unsubscribe();
    this.directorySub=this.archives.getPlayersIndex().subscribe({
      next:rows=>{this.directory=rows.filter(p=>p.playerName && p.playerTPId>0)
        .map(player=>({key:comparisonName(player.playerName!),player}));this.directoryBusy=false;},
      error:()=>{this.directoryBusy=false;this.directoryFailed=true;}
    });
  }
  search(i:number,q:string){
    const s=this.slots[i]; s.sub?.unsubscribe(); Object.assign(s,slot(),{query:q});
    if(q.trim().length<2)return;
    const words=comparisonName(q.trim()).split(/\s+/);
    for(const entry of this.directory){
      if(entry.player.playerTPId!==this.slots[1-i].player?.playerTPId && words.every(w=>entry.key.includes(w))) s.options.push(entry.player);
      if(s.options.length===12)break;
    }
  }
  select(i:number,p:PlayerIndex){
    if(p.playerTPId===this.slots[1-i].player?.playerTPId)return;
    const s=this.slots[i]; s.sub?.unsubscribe();
    Object.assign(s,slot(),{query:p.playerName,player:p,busy:true});
    const id=p.playerTPId;
    const history=this.archives.getTsHistory(id).pipe(map(raw=>{
      const h=raw?.data??raw;
      if(!h || Number(h.p)!==id || !h.s || typeof h.s!=='object') throw new Error('Invalid player history');
      return h as PlayerTsHistoryRaw;
    }),catchError(err=>err.status===404?of(null):throwError(()=>err)));
    s.sub=forkJoin({history,matches:this.archives.getPlayerMatches(id)}).subscribe({
      next:packet=>{s.packet=packet;s.busy=false;this.refresh();},error:()=>{s.busy=false;s.failed=true;}
    });
  }
  get dateValid(){return !this.before || (/^\d{4}-\d{2}-\d{2}$/.test(this.before) && this.before<=this.today);}
  refresh(){for(const s of this.slots) s.view=s.packet && s.player && this.dateValid
    ? snapshot(s.player.playerTPId,s.packet.history,s.packet.matches,this.scope,this.before,this.today) : null;}
  wp(mode:typeof modes[number],i:number){
    const [a,b]=this.slots;
    const p=a.view && b.view ? compareSnapshots(a.view,b.view,mode) : null;
    return p===null?'—':this.regional.number(100*(i===0?p:1-p),2)+'%';
  }
  ngOnDestroy(){this.directorySub?.unsubscribe();for(const s of this.slots)s.sub?.unsubscribe();}
}
