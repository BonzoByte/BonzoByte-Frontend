import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { RegionalSettingsService } from '../../core/services/regional-settings.service';

@Component({
    selector: 'app-model-odds-format-help',
    standalone: true,
    imports: [TranslateModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <div class="heading">
        <ng-content select="label"></ng-content>
        <button type="button" class="info" [attr.aria-label]="'matchGrid.oddsFormatHelpLabel' | translate"
                [attr.aria-expanded]="open" [attr.aria-controls]="panelId"
                (click)="open = !open" (keydown.escape)="closeHelp($event)">
          <span class="bi bi-info-circle" aria-hidden="true"></span>
        </button>
      </div>
      <div class="examples" [id]="panelId" [hidden]="!open">
        <p><strong dir="ltr">{{ regional.number(2.5, 2) }} = 3/2 = +150</strong>
          {{ 'matchGrid.oddsFormatHelpText' | translate }}</p>
        <p><strong dir="ltr">{{ regional.number(1.5, 2) }} = 1/2 = −200</strong>
          {{ 'matchGrid.oddsFormatFavouriteHelp' | translate:{chance: regional.number(100 / 1.5, 2)} }}</p>
      </div>`,
    styles: [`
      :host { display:block; }
      .heading { display:flex; align-items:center; gap:.3rem; }
      button.info { display:inline-grid; place-items:center; width:1.75rem; height:1.75rem; flex:none;
        padding:0; border:0; border-radius:50%; cursor:pointer; font:inherit; line-height:1;
        color:inherit; background:transparent; }
      .info:hover, .info[aria-expanded=true] { background:var(--bb-border, #52606840); }
      .info:focus-visible { outline:2px solid currentColor; outline-offset:1px; }
      p { margin:.2rem 0 .45rem; line-height:1.4; font-size:.875rem; }
      strong { font-variant-numeric:tabular-nums; white-space:nowrap; margin-inline-end:.25em; }
    `]
})
export class ModelOddsFormatHelpComponent {
    @Input({required:true}) panelId!: string;
    open = false;
    constructor(public regional: RegionalSettingsService) {}
    closeHelp(event: Event): void {
        if (!this.open) return;
        this.open = false;
        event.preventDefault();
        event.stopPropagation();
    }
}
