import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DocumentsService } from '../../core/services/documents.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { SharedModule } from '../../shared/shared.module';

/**
 * Conditions générales d'utilisation et du paiement par étapes (DC-07) : lecture d'une version,
 * acceptation de la version en vigueur. Chaque contrat garde sa version (R-20).
 */
@Component({
  selector: 'gj-conditions',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ cg?.titre || ('Conditions générales' | t) }}</h2>
        <p *ngIf="cg">{{ 'Version' | t }} {{ cg.version }} · {{ 'en vigueur depuis le' | t }} {{ cg.enVigueurLe | date: 'dd/MM/yyyy' }}</p>
      </div>
    </div>
    <div class="squelette" *ngIf="!cg"></div>
    <ng-container *ngIf="cg">
      <section class="carte-section" *ngIf="cg.resume">
        <div class="carte-section__entete"><h3>{{ 'L’essentiel' | t }}</h3></div>
        <ul><li *ngFor="let l of lignes(cg.resume)">{{ l }}</li></ul>
      </section>
      <section class="carte-section texte-cg">
        <p *ngFor="let l of lignes(cg.contenu)" [class.titre-cg]="estTitre(l)">{{ l }}</p>
      </section>
      <section class="carte-section" *ngIf="aAccepter && !version">
        <label class="case"><input type="checkbox" [(ngModel)]="lu" /> {{ 'J’ai lu et j’accepte les conditions générales' | t }} ({{ 'version' | t }} {{ cg.version }})</label>
        <div class="actions actions--fin">
          <button type="button" [disabled]="!lu || envoi" (click)="accepter()">{{ 'Accepter' | t }}</button>
        </div>
      </section>
      <p class="info" *ngIf="!aAccepter && !version">{{ 'Vous avez accepté cette version.' | t }}</p>
    </ng-container>
  `,
  styles: [`.texte-cg p { margin: 6px 0; } .titre-cg { font-weight: 700; margin-top: 14px !important; }`]
})
export class ConditionsComponent implements OnInit {
  cg: any = null;
  aAccepter = false;
  version = '';
  lu = false;
  envoi = false;

  constructor(private docs: DocumentsService, private auth: AuthService, private toast: ToastService,
              private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.version = this.route.snapshot.queryParamMap.get('version') ?? '';
    this.docs.conditions(this.version || undefined).subscribe(c => (this.cg = c));
    if (this.auth.estConnecte()) {
      this.auth.rafraichirCompte().subscribe(c => (this.aAccepter = !!c.cgAAccepter));
    }
  }

  lignes(t: string): string[] {
    return String(t ?? '').split('\n').map(x => x.trim()).filter(x => x);
  }

  estTitre(l: string): boolean {
    return /^\d+\.\s/.test(l);
  }

  accepter(): void {
    this.envoi = true;
    this.docs.accepterConditions(this.cg.version).subscribe({
      next: () => {
        this.envoi = false;
        this.aAccepter = false;
        this.auth.rafraichirCompte().subscribe();
        this.toast.succes('Conditions générales acceptées.');
        const retour = this.route.snapshot.queryParamMap.get('retour');
        if (retour) {
          this.router.navigateByUrl(retour);
        }
      },
      error: () => (this.envoi = false)
    });
  }
}
