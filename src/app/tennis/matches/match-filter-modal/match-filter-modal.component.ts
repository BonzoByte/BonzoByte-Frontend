/* eslint-disable @typescript-eslint/consistent-type-definitions */
import { CommonModule } from '@angular/common';
import {
    Component,
    EventEmitter,
    inject,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    ViewEncapsulation
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { BbModalShellComponent } from '../../../shared/ui/bb-modal-shell.component/bb-modal-shell.component';
import { PROBABILITY_FIRST } from '../../../core/helpers/model-odds';
import type { ModelOddsFormat } from '../../../core/helpers/model-odds';
import { ModelOddsPreferenceService } from '../../../core/services/model-odds-preference.service';
import { ModelOddsFormatHelpComponent } from '../../../shared/ui/model-odds-format-help.component';
import { Subscription } from 'rxjs';

export type MatchStatus = 'all' | 'completed' | 'incomplete' | 'not-played' | 'pending';
export type OddsFilter = 'all' | 'with' | 'without';
export type ValueFilter = 'all' | 'valueOnly';
export type ConfidenceFilter = 'all' | '60' | '70' | '80';
export const DEFAULT_MATCH_STATUS: MatchStatus = PROBABILITY_FIRST ? 'all' : 'completed';
export const DEFAULT_ODDS_FILTER: OddsFilter = PROBABILITY_FIRST ? 'all' : 'with';
export const DEFAULT_VALUE_FILTER: ValueFilter = PROBABILITY_FIRST ? 'all' : 'valueOnly';
export type FilterPayload = {
    plBasis?: 'fair' | 'median';
    startDate: string | null;
    endDate: string | null;
    option: string;
    surfaceIds: number[];
    tournamentTypeIds: number[];
    strengthStars: number[];
    status: MatchStatus;
    odds: 'all' | 'with' | 'without';
    valueFilter: 'all' | 'valueOnly';
    confidence: ConfidenceFilter;
};

@Component({
    selector: 'app-match-filter-modal',
    standalone: true,
    templateUrl: './match-filter-modal.component.html',
    imports: [CommonModule, FormsModule, BbModalShellComponent, TranslateModule, ModelOddsFormatHelpComponent],
    encapsulation: ViewEncapsulation.None
})
export class MatchFilterModalComponent implements OnChanges, OnInit, OnDestroy {
    readonly probabilityFirst = PROBABILITY_FIRST;
    private readonly oddsPreference = inject(ModelOddsPreferenceService);
    private oddsDraft?: { actor: string | null; value: ModelOddsFormat };
    private saveSubscription?: Subscription;
    savingOddsFormat = false;
    get selectedOddsFormat(): ModelOddsFormat {
        return this.oddsDraft && this.oddsDraft.actor === this.oddsPreference.actor
            ? this.oddsDraft.value : this.oddsPreference.format();
    }
    selectOddsFormat(value: ModelOddsFormat): void { this.oddsDraft = { actor: this.oddsPreference.actor, value }; }
    @Output() closed = new EventEmitter<void>();
    @Output() filterApplied = new EventEmitter<FilterPayload>();
    @Output() resetFilter = new EventEmitter<void>();

  // Preserve legacy outputs while parent components still subscribe to them.
    @Output() surfaceFilterChanged = new EventEmitter<number | null>();
    @Output() tournamentTypeFilterChanged = new EventEmitter<number | null>();
    @Output() tournamentLevelFilterChanged = new EventEmitter<number | null>(); // legacy

    @Input() activeDateFilter = 'all';
    @Input() activeFromDate: string | null = null;
    @Input() activeToDate: string | null = null;

    @Input() activeSurfaceIds: number[] = [];
    @Input() activeTournamentTypeIds: number[] = [];

  // Preserve the legacy input for parent compatibility even though the UI no longer uses it.
    @Input() activeTournamentLevelIds: number[] = [];

  /** The parent may provide active strength stars; otherwise keep the default selection. */
    @Input() activeStrengthStars: number[] = [];

    @Input() minDate!: Date;
    @Input() maxDate!: Date;

    @Input() activeStatus: MatchStatus = DEFAULT_MATCH_STATUS;
    @Input() activeOdds: OddsFilter = DEFAULT_ODDS_FILTER;
    @Input() selectedOdds: OddsFilter = DEFAULT_ODDS_FILTER;
    @Input() activeValueFilter: ValueFilter = DEFAULT_VALUE_FILTER;
    @Input() activeConfidence: ConfidenceFilter = 'all';
    @Input() activePlBasis: 'fair' | 'median' = 'fair';
    selectedPlBasis: 'fair' | 'median' = 'fair';

    selectedStatus: MatchStatus = DEFAULT_MATCH_STATUS;
    private readonly DEFAULT_STATUS: MatchStatus = DEFAULT_MATCH_STATUS;
    private readonly DEFAULT_ODDS: OddsFilter = DEFAULT_ODDS_FILTER;
    private readonly DEFAULT_VALUE: ValueFilter = DEFAULT_VALUE_FILTER;
    private readonly DEFAULT_CONFIDENCE: ConfidenceFilter = 'all';

    selectedValueFilter: ValueFilter = DEFAULT_VALUE_FILTER;
    selectedConfidence: ConfidenceFilter = 'all';

    dateOptions = [
        { label: 'matchFilter.dateAll', value: 'all' },
        { label: 'matchFilter.dateYear', value: 'year' },
        { label: 'matchFilter.dateMonth', value: 'month' },
        { label: 'matchFilter.dateWeek', value: 'week' },
        { label: 'matchFilter.dateCustom', value: 'custom' }
    ];

    surfaces = [
        { _id: 1, surface: 'matchFilter.indoors', indicator: 'carpet' },
        { _id: 2, surface: 'surfaces.clay', indicator: 'clay' },
        { _id: 3, surface: 'surfaces.grass', indicator: 'grass' },
        { _id: 4, surface: 'surfaces.hard', indicator: 'hard' },
        { _id: 5, surface: 'surfaces.unknown', indicator: 'unknown' }
    ];

    tournamentTypes = [
        { _id: 2, type: 'ATP' },
        { _id: 4, type: 'WTA' }
    ];

    strengthOptions: number[] = [0, 1, 2, 3, 4, 5];
    selectedDateOption = 'all';
    selectedSurfaceIds: number[] = [];
    selectedTournamentTypeIds: number[] = [];
    selectedStrengthStars: number[] = [];

    customFromDate: string | null = null;
    customToDate: string | null = null;

    errorMessage = '';

    private readonly DEFAULT_SURFACES = [1, 2, 3, 4, 5];
    private readonly DEFAULT_TYPES = [2, 4];
    private readonly DEFAULT_STRENGTH = [0, 1, 2, 3, 4, 5];

    ngOnInit(): void {
        document.body.classList.add('modal-open');
    }

    ngOnDestroy(): void {
        this.saveSubscription?.unsubscribe();
        document.body.classList.remove('modal-open');
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['activePlBasis']) this.selectedPlBasis = this.activePlBasis;
        if (changes['activeDateFilter']) {
            this.selectedDateOption = this.activeDateFilter || 'all';
        }

        // custom dates only when option=custom
        if (this.selectedDateOption === 'custom') {
            this.customFromDate = this.activeFromDate || null;
            this.customToDate = this.activeToDate || null;
        } else {
            this.customFromDate = null;
            this.customToDate = null;
        }

        if (changes['activeSurfaceIds']) { this.selectedSurfaceIds = Array.isArray(this.activeSurfaceIds) ? [...this.activeSurfaceIds] : []; }
        if (!this.selectedSurfaceIds.length) this.selectedSurfaceIds = [...this.DEFAULT_SURFACES];
        if (changes['activeTournamentTypeIds']) { this.selectedTournamentTypeIds = Array.isArray(this.activeTournamentTypeIds) ? [...this.activeTournamentTypeIds] : []; }
        if (!this.selectedTournamentTypeIds.length) this.selectedTournamentTypeIds = [...this.DEFAULT_TYPES];
        if (changes['activeStrengthStars']) { this.selectedStrengthStars = Array.isArray(this.activeStrengthStars) ? [...this.activeStrengthStars] : []; }
        if (!this.selectedStrengthStars.length) { this.selectedStrengthStars = [...this.DEFAULT_STRENGTH]; }
        if (!this.selectedStrengthStars.length) this.selectedStrengthStars = [...this.DEFAULT_STRENGTH];
        if (changes['activeStatus']) { this.selectedStatus = this.activeStatus || this.DEFAULT_STATUS; }
        if (changes['activeOdds']) { this.selectedOdds = this.activeOdds || this.DEFAULT_ODDS; }
        if (changes['activeValueFilter']) {this.selectedValueFilter = this.activeValueFilter || this.DEFAULT_VALUE;}
        if (changes['activeConfidence']) { this.selectedConfidence = this.activeConfidence || this.DEFAULT_CONFIDENCE; }

        this.errorMessage = '';
    }

    close(): void {
        if (this.savingOddsFormat) return;
        document.body.classList.remove('modal-open');
        this.closed.emit();
    }

    onDateOptionChange(): void {
        this.errorMessage = '';
        if (this.selectedDateOption !== 'custom') {
            this.customFromDate = null;
            this.customToDate = null;
        }
    }

    apply(): void {
        if (this.savingOddsFormat) return;
        this.errorMessage = '';

        const { startDate, endDate } = this.resolveDates();
        if (this.errorMessage) return;

        const payload: FilterPayload = {
            plBasis: this.selectedPlBasis,
            option: this.selectedDateOption,
            startDate,
            endDate,
            surfaceIds: (this.selectedSurfaceIds || []).map(Number),
            tournamentTypeIds: (this.selectedTournamentTypeIds || []).map(Number),
            strengthStars: (this.selectedStrengthStars || []).map(Number),
            status: this.selectedStatus,
            odds: this.selectedOdds,
            valueFilter: this.selectedValueFilter,
            confidence: this.selectedConfidence,
        };

        // Emitting even an identical filter opts the parent out of automatic daily filters.
        const filtersChanged = !this.sameFilters();
        const finish = () => filtersChanged ? this.filterApplied.emit(payload) : this.close();
        const draft = this.oddsDraft;
        if (!draft || (draft.actor === this.oddsPreference.actor && draft.value === this.oddsPreference.format())) {
            finish();
            return;
        }
        this.savingOddsFormat = true;
        this.saveSubscription = this.oddsPreference.setFormat(draft.value, draft.actor).subscribe({
            next: () => { this.savingOddsFormat = false; this.oddsDraft = undefined; finish(); },
            error: () => {
                this.savingOddsFormat = false;
                if (draft.actor !== this.oddsPreference.actor) this.oddsDraft = undefined;
                this.errorMessage = 'profile.updateFailed';
            }
        });
    }

    private sameFilters(): boolean {
        const sameIds = (ids: number[], active: number[], defaults: number[]) => {
            const current = new Set(ids), original = new Set(active?.length ? active : defaults);
            return current.size === original.size && [...current].every(id => original.has(id));
        };
        return this.selectedDateOption === (this.activeDateFilter || 'all') &&
            (this.selectedDateOption !== 'custom' ||
                (this.customFromDate === (this.activeFromDate || null) && this.customToDate === (this.activeToDate || null))) &&
            this.selectedStatus === (this.activeStatus || this.DEFAULT_STATUS) &&
            this.selectedOdds === (this.activeOdds || this.DEFAULT_ODDS) &&
            this.selectedValueFilter === (this.activeValueFilter || this.DEFAULT_VALUE) &&
            this.selectedConfidence === (this.activeConfidence || this.DEFAULT_CONFIDENCE) &&
            this.selectedPlBasis === this.activePlBasis &&
            sameIds(this.selectedSurfaceIds, this.activeSurfaceIds, this.DEFAULT_SURFACES) &&
            sameIds(this.selectedTournamentTypeIds, this.activeTournamentTypeIds, this.DEFAULT_TYPES) &&
            sameIds(this.selectedStrengthStars, this.activeStrengthStars, this.DEFAULT_STRENGTH);
    }

    reset(): void {
        if (this.savingOddsFormat) return;
        this.oddsDraft = undefined; // Reset filters, not a saved display preference.
        this.selectedPlBasis = 'fair';
        this.errorMessage = '';
        this.selectedDateOption = 'all';
        this.customFromDate = null;
        this.customToDate = null;
        this.selectedSurfaceIds = [...this.DEFAULT_SURFACES];
        this.selectedTournamentTypeIds = [...this.DEFAULT_TYPES];
        this.selectedStrengthStars = [...this.DEFAULT_STRENGTH];
        this.selectedStatus = this.DEFAULT_STATUS;
        this.selectedOdds = this.DEFAULT_ODDS;
        this.selectedValueFilter = this.DEFAULT_VALUE;
        this.selectedConfidence = this.DEFAULT_CONFIDENCE;
        this.resetFilter.emit();
    }

    isLastSelected(arr: number[], id: number): boolean {
        return Array.isArray(arr) && arr.length === 1 && arr[0] === id;
    }

    // ---- toggles ----

    toggleSurface(id: number): void {
        this.selectedSurfaceIds = this.toggleIdWithMinOne(this.selectedSurfaceIds, id);
    }

    get areAllSurfacesSelected(): boolean {
        return this.DEFAULT_SURFACES.every(id => this.selectedSurfaceIds.includes(id));
    }

    get areSomeSurfacesSelected(): boolean {
        return this.selectedSurfaceIds.length > 0 && !this.areAllSurfacesSelected;
    }

    toggleAllSurfaces(): void {
        this.selectedSurfaceIds = [...this.DEFAULT_SURFACES];
    }

    toggleTournamentType(id: number): void {
        this.selectedTournamentTypeIds = this.toggleIdWithMinOne(this.selectedTournamentTypeIds, id);
    }

    toggleStrengthStar(star: number): void {
        this.selectedStrengthStars = this.toggleIdWithMinOne(this.selectedStrengthStars, star);
    }

    private toggleIdWithMinOne(selected: number[], id: number): number[] {
        const has = selected.includes(id);

    // Keep at least one tour selected.
        if (has && selected.length === 1) return selected;

        if (has) return selected.filter(x => x !== id);
        return [...selected, id];
    }

    // ---- date logic ----

    private resolveDates(): { startDate: string | null; endDate: string | null } {
        // all → no restriction
        if (this.selectedDateOption === 'all') return { startDate: null, endDate: null };

        // custom → must be valid
        if (this.selectedDateOption === 'custom') {
            const from = this.customFromDate || null;
            const to = this.customToDate || null;

            if (!from || !to) {
                this.errorMessage = 'matchFilter.dateRequired';
                return { startDate: null, endDate: null };
            }

            // swap if needed
            let a = from;
            let b = to;
            if (a > b) [a, b] = [b, a];

            // clamp to min/max (defensive)
            const min = this.minDate ? this.fmt(this.minDate) : null;
            const max = this.maxDate ? this.fmt(this.maxDate) : null;

            if (min && a < min) a = min;
            if (max && b > max) b = max;

            return { startDate: a, endDate: b };
        }

      // Relative ranges are anchored to maxDate, the newest available match, not today.
        if (!this.maxDate) {
            const today = new Date();
            return { startDate: this.calcRelativeFrom(today, this.selectedDateOption), endDate: this.fmt(today) };
        }

        const end = new Date(this.maxDate);
        const startIso = this.calcRelativeFrom(end, this.selectedDateOption);
        const endIso = this.fmt(end);

        // clamp start to minDate (defensive)
        const minIso = this.minDate ? this.fmt(this.minDate) : null;
        let start = startIso;
        if (minIso && start && start < minIso) start = minIso;

        return { startDate: start, endDate: endIso };
    }

    private calcRelativeFrom(end: Date, option: string): string | null {
        const start = new Date(end);
        switch (option) {
            case 'year':
                start.setFullYear(start.getFullYear() - 1);
                break;
            case 'month':
                start.setMonth(start.getMonth() - 1);
                break;
            case 'week':
                start.setDate(start.getDate() - 7);
                break;
            default:
                return null;
        }
        return this.fmt(start);
    }

    private fmt(d: Date): string {
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }
}
