import {CommonModule} from '@angular/common';
import {Component, Input, OnChanges} from '@angular/core';
import {TranslateModule} from '@ngx-translate/core';
import {RegionalSettingsService} from '../../../core/services/regional-settings.service';
import {NN_FEATURE_HELP} from '../../../localization/nn/match-details-nn-help';
import annualGlossary from '../../../localization/nn/annual-161-glossary.json';
import {NnTabVm} from './match-details-vm';
import {localizedArchiveNotes, nativeTraceEntry, TraceNote} from './prediction-trace-localized';
import {TRACE_GROUPS, traceGroup, traceSection, traceHelp, traceTiming, TraceGroup} from './prediction-trace';

interface Entry { key:string; label:string; help:string; value:string; raw:unknown; }
interface Slice { id:string; rows:Entry[]; }
interface Family { id:TraceGroup; count:number; slices:Slice[]; }
const glyphs: Record<TraceGroup,string> = {
  context:'M4 5h16v14H4z M12 5v14 M4 9h16 M4 15h16',
  history:'M3 18h18 M4 14l4-5 4 3 7-8',
  wp:'M3 19h18 M6 16v-4 M12 16V8 M18 16V4',
  rating:'M4 7h7m4 0h5 M4 17h3m4 0h9 M11 4v6h4V4z M7 14v6h4v-6z',
  ts5l:'M4 18l5-8 4 3 7-8 M4 21h16 M16 5h4v4',
  h2h:'M3 8h16l-4-4 M21 16H5l4 4', other:'M4 5h16 M4 12h16 M4 19h16'
};
@Component({selector:'app-prediction-trace',standalone:true,imports:[CommonModule,TranslateModule],
  templateUrl:'./prediction-trace.component.html',styleUrl:'./prediction-trace.component.scss'})
export class PredictionTraceComponent implements OnChanges {
  @Input({required:true}) record!:NnTabVm;
  groups:Family[]=[];
  notes:TraceNote[]=[];
  active?:Family;
  slice?:Slice;
  readonly icons=glyphs;
  get timing(){return traceTiming(this.record.provenance,this.record.publishedBeforeStart);}
  constructor(private region:RegionalSettingsService){}
  private txt(key:string,fallback:string){const s=this.region.text(key);return s===key?fallback:s;}
  ngOnChanges(){
    const annual=this.record.version.startsWith('annual-161-v1:');
    const lang=this.region.language();
    const hr=lang==='hr';
    const glossaryLanguage=hr?'hr':(lang==='en'||lang==='en-US'?'en':null);
    this.notes=localizedArchiveNotes(this.record.provenance);
    const buckets=new Map<TraceGroup,Entry[]>();
    for(const group of this.record.groups)for(const item of group.items){
      const k=item.featureName, id=traceGroup(k);
      const custom=glossaryLanguage ? traceHelp(k,hr,annual) : nativeTraceEntry(k,annual,(key,p)=>this.region.text(key,p));
      const rows=buckets.get(id)??[];
      // Definitions describe the annual input contract, not every archive sharing a key.
      const verifiedLabel=annual && glossaryLanguage && Object.prototype.hasOwnProperty.call(annualGlossary,k)
        ? annualGlossary[k as keyof typeof annualGlossary][glossaryLanguage] : undefined;
      rows.push({key:k,label:verifiedLabel??custom?.[0]??this.txt('nn.features.'+k+'.label',glossaryLanguage==='en'?item.label:k),
        help:custom?.[1]??this.txt('nn.features.'+k+'.shortDescription',
          (glossaryLanguage==='en'?NN_FEATURE_HELP[k]?.shortDescription:undefined)??this.region.text('predictionTrace.undocumented')),
        value:item.displayValue,raw:item.value});
      buckets.set(id,rows);
    }
    this.groups=([...TRACE_GROUPS,'other'] as TraceGroup[]).filter(id=>buckets.has(id)).map(id=>{
      const rows=buckets.get(id)!;
      const slices=new Map<string,Entry[]>();
      for(const row of rows){
        const section=traceSection(id,row.key);
        if(!slices.has(section))slices.set(section,[]);
        slices.get(section)!.push(row);
      }
      return {id,count:rows.length,slices:Array.from(slices,([key,items])=>({id:key,rows:items}))};
    });
    this.active=undefined;
    this.slice=undefined;
  }
  select(group:Family){
    this.active=this.active===group?undefined:group;
    this.slice=this.active?.slices[0];
  }
}
