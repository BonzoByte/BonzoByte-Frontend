import { Match } from '../models/tennis.model';
type Side={id:number;country:string[];rank:string;seed:string};
interface Grid{eventId:number;linkMatchId?:number;title:string;tour:'ATP'|'WTA';round:string;levelId:number|null;level:string;
    surfaceId:number|null;surface:string;country:string[];players:[Side,Side];forecast?:{p:number;at:string};estimate?:number;insufficient?:boolean}
export interface AnnouncedFixtures {day:string;matches:{id:number;names:string[];start:string|null;grid?:Grid}[]}
/** Carry the model display across the draw -> full archive handover. Never change scoring eligibility. */
export function retainDrawEstimate(row:Match, draw?:Match):Match{
    if(!draw || row.retrospectiveModelDisplay || row.matchTPId!==draw.matchTPId ||
        row.tournamentEventTPId!==draw.tournamentEventTPId || row.dateTime?.slice(0,10)!==draw.dateTime?.slice(0,10))return row;
    const same=row.player1TPId===draw.player1TPId && row.player2TPId===draw.player2TPId;
    if(!same && !(row.player1TPId===draw.player2TPId && row.player2TPId===draw.player1TPId))return row;
    const a=draw.retrospectiveModelDisplay?.player1 ?? (draw.modelProbabilityPlayer1!=null?draw.modelProbabilityPlayer1/100:null);
    if(a==null||!Number.isFinite(a)||a<=0||a>=1)return row;
    return {...row,retrospectiveModelDisplay:{player1:same?a:1-a,player2:same?1-a:a,dateOnly:true}};
}
/** Adapt only at the input boundary: all filters, layouts, sorting and row components stay shared. */
export function announcedMatches(packet:AnnouncedFixtures,day:string):Match[]{
    if(packet?.day!==day||!Array.isArray(packet.matches))throw Error('Unexpected schedule date');
    return packet.matches.filter(row=>row.grid).map(({id,names,start,grid})=>{
        const g=grid!;
        const [a,b]=g.players, f=g.forecast;
        return {matchTPId:id,matchId:null,...(Number.isSafeInteger(g.linkMatchId)&&g.linkMatchId!>0?{linkMatchId:g.linkMatchId}:{}),
            dateTime:day+'T00:00:00',sourceTimePrecision:'date',plannedStartUtc:start,
            plannedStartChecked:true,plannedStartKind:start?'not-before':null,isFinished:false,roundName:g.round,
            tournamentEventTPId:g.eventId,tournamentEventName:g.title,tournamentTypeId:g.tour==='ATP'?2:4,
            tournamentTypeName:g.tour,tournamentLevelId:g.levelId??undefined,tournamentLevelName:g.level,
            tournamentEventCountryTPId:0,tournamentEventCountryISO2:g.country[0],tournamentEventCountryISO3:g.country[1],
            tournamentEventCountryFull:'',surfaceId:g.surfaceId??undefined,surface:g.surface,
            player1TPId:a.id,player1Name:names[0],player1CountryISO2:a.country[0],player1CountryISO3:a.country[1],
            player1CountryTPId:0,player1CountryFull:'',player1Rank:a.rank,player1Seed:a.seed,
            player2TPId:b.id,player2Name:names[1],player2CountryISO2:b.country[0],player2CountryISO3:b.country[1],
            player2CountryTPId:0,player2CountryFull:'',player2Rank:b.rank,player2Seed:b.seed,dateModelInsufficientHistory:g.insufficient,
            ...(f?{publicForecastIssuedAtUtc:f.at,modelProbabilityPlayer1:f.p*100,modelProbabilityPlayer2:(1-f.p)*100,
                predictionEligible:true,...(f.p!==0.5?{issuedGridPick:{p1:f.p,archivedWinner:null}}:{})}:
                typeof g.estimate==='number'&&g.estimate>0&&g.estimate<1?
                    {retrospectiveModelDisplay:{player1:g.estimate,player2:1-g.estimate,dateOnly:true}}:{})};
    });
}
