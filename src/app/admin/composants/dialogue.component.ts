import { Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * Fenetre de confirmation avec motif ecrit : toute action de l'equipe sur un compte ou un
 * contenu est motivee (journal + message a la personne concernee).
 */
@Component({
  selector: 'gj-dialogue',
  template: `
    <div class="dialogue-voile" (click)="annuler.emit()">
      <div class="dialogue" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <h3>{{ titre }}</h3>
        <p class="aide" *ngIf="explication">{{ explication }}</p>
        <form (ngSubmit)="envoyer()">
          <ng-content></ng-content>
          <ng-container *ngIf="avecMotif">
            <label for="motif-dialogue">{{ libelleMotif | t }}</label>
            <textarea id="motif-dialogue" name="motif" [(ngModel)]="motif" [required]="motifObligatoire" maxlength="1000"></textarea>
          </ng-container>
          <div class="actions actions--fin" style="margin-top: 14px">
            <button type="button" class="btn-secondaire" (click)="annuler.emit()">{{ 'Annuler' | t }}</button>
            <button type="submit" [class]="danger ? 'btn-danger' : ''" [disabled]="occupe || (avecMotif && motifObligatoire && !motif.trim())">
              {{ bouton }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class DialogueComponent {
  @Input() titre = '';
  @Input() explication = '';
  @Input() bouton = 'Confirmer';
  @Input() danger = false;
  @Input() avecMotif = true;
  @Input() motifObligatoire = true;
  @Input() libelleMotif = 'Motif (visible dans le journal et envoyé à la personne)';
  @Input() occupe = false;
  @Output() valider = new EventEmitter<string>();
  @Output() annuler = new EventEmitter<void>();
  motif = '';

  envoyer(): void {
    if (this.avecMotif && this.motifObligatoire && !this.motif.trim()) {
      return;
    }
    this.valider.emit(this.motif.trim());
  }
}
