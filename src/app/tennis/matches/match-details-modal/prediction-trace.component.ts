import {CommonModule} from '@angular/common';
import {Component, Input, OnChanges} from '@angular/core';
import {TranslateModule} from '@ngx-translate/core';
import {RegionalSettingsService} from '../../../core/services/regional-settings.service';
import {NN_FEATURE_HELP} from '../../../localization/nn/match-details-nn-help';
import annualGlossary from '../../../localization/nn/annual-161-glossary.json';
import {NnTabVm} from './match-details-vm';
import {TRACE_GROUPS, traceGroup, traceHelp, traceTiming, TraceGroup} from './prediction-trace';

interface Entry { key:string; label:string; help:string; value:string; raw:unknown; }
@Component({selector:'app-prediction-trace',standalone:true,imports:[CommonModule,TranslateModule],
  templateUrl:'./prediction-trace.component.html',styleUrl:'./prediction-trace.component.scss'})
export class PredictionTraceComponent implements OnChanges {
  @Input({required:true}) record!:NnTabVm;
  groups:{id:TraceGroup; rows:Entry[]}[]=[];
  open=new Set<string>(); inputs=false;
  get allOpen(){return this.groups.every(g=>this.open.has(g.id));}
  get timing(){return traceTiming(this.record.provenance,this.record.publishedBeforeStart);}
  constructor(private region:RegionalSettingsService){}
  private txt(key:string,fallback:string){const s=this.region.text(key);return s===key?fallback:s;}
  ngOnChanges(){
    const annual=this.record.version.startsWith('annual-161-v1:');
    const lang=this.region.language();
    const hr=lang==='hr';
    const glossaryLanguage=hr?'hr':(lang==='en'||lang==='en-US'?'en':null);
    const buckets=new Map<TraceGroup,Entry[]>();
    for(const group of this.record.groups)for(const item of group.items){
      const k=item.featureName, id=traceGroup(k);
      const custom=traceHelp(k,hr,annual);
      const rows=buckets.get(id)??[];
      // Definitions describe the annual input contract, not every archive sharing a key.
      const verifiedLabel=annual && glossaryLanguage && Object.prototype.hasOwnProperty.call(annualGlossary,k)
        ? annualGlossary[k as keyof typeof annualGlossary][glossaryLanguage] : undefined;
      rows.push({key:k,label:verifiedLabel??custom?.[0]??this.txt('nn.features.'+k+'.label',item.label),
        help:custom?.[1]??this.txt('nn.features.'+k+'.shortDescription',
          NN_FEATURE_HELP[k]?.shortDescription??this.txt('predictionTrace.undocumented','No verified definition is available yet.')),
        value:item.displayValue,raw:item.value});
      buckets.set(id,rows);
    }
    this.groups=([...TRACE_GROUPS,'other'] as TraceGroup[]).filter(id=>buckets.has(id)).map(id=>({id,rows:buckets.get(id)!}));
    this.open=new Set(this.groups.slice(0,1).map(g=>g.id));
  }
  toggle(id:string){if(this.open.has(id))this.open.delete(id);else this.open.add(id);}
  toggleAll(){this.open=this.allOpen?new Set():new Set(this.groups.map(g=>g.id));}
}
