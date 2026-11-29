import type { HistoricalGridProof } from './historical-grid-handoff';

// Retained public fields (UTC normalized to milliseconds), never a regenerated model.
// Immutable objects in BonzoByte/BonzoByte-Frontend:
// 56e8b8be27a6e6aaa8f18fda1b608660cd61b941/fixtures/1.json           (public before play)
// ca3fc83d6c7bc4dfb2d714601155f411d073398b/fixtures/2026-11-28.json (dated, winner-first draw)
// aeda3c8623eb840ab64c92d2c231b82dfac75d8e/results/announced-20261128.json
// Reviewed GRID-ONLY correction: 827566083 has one TP final, on Nov 28. Nov 27
// was a scoreless listing; the Nov 13 scoreless canonical row is 827535232.
// The competing-edition-round-player-pair canonical hold is NOT released.
// This is a dated allowlist, not a rolling archive or an automatic publisher.
const day = '2026-11-28', publicAt = '2026-11-27T22:26:36Z', observedAt = '2026-11-28T09:30:10.797Z';
export const historicalGridEvidence: readonly HistoricalGridProof[] = [
    {
        day, gridReview:{uniqueFinalDay:day,fixture:827566083,event:235323,players:[582428,541488]},
        draw:{id:827566083,names:['Mcphee Kaylah','Dunne Katy'],start:'2026-11-28T00:31:00.000Z',
            grid:{eventId:235323,title:'Asia UTR Pro Tennis Series (exh.)',tour:'WTA',round:'',levelId:2,level:'',
                surfaceId:5,surface:'unknown',country:['WD','WLD'],players:[
                    {id:582428,country:['AU','AUS'],rank:'1474',seed:''},{id:541488,country:['GB','GBR'],rank:'631',seed:''}],
                forecast:{p:0.48671142921860655,at:'2026-11-27T12:22:18.993Z'}}},
        before:{fixture:827566083,event:235323,players:[541488,582428],p:0.5132885707813934,
            issued:'2026-11-27T12:22:18.993Z',publicAt,plannedStart:'2026-11-28T00:00:00.000Z'},
        final:{day,observedAt,row:[827566083,null,582428,541488,235323,'2:0','6:0 6:0']}
    }
];
