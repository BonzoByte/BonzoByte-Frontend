import { Injectable } from '@angular/core';
import { formatModelOdds } from '../helpers/model-odds';
import { ModelOddsPreferenceService } from './model-odds-preference.service';
import { RegionalSettingsService } from './regional-settings.service';

@Injectable({ providedIn: 'root' })
export class ModelOddsDisplayService {
  constructor(private preference: ModelOddsPreferenceService, private regional: RegionalSettingsService) {}
  get format() { return this.preference.format(); }
  text(price: number | null | undefined): string {
    return formatModelOdds(price, this.format, (n, digits) => this.regional.number(n, digits));
  }
}
