import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output } from '@angular/core';

/**
 * Fenetre qui s'ouvre au-dessus de la page (demandes 3, 5 et 7 du 31/12) : la personne n'a plus a
 * descendre en bas de l'ecran pour trouver le formulaire. Echap ou un clic a cote la ferme.
 */
@Component({
  selector: 'gj-fenetre',
  template: `
    <div class="dialogue-voile" (click)="fermer.emit()">
      <div class="dialogue dialogue--large" role="dialog" aria-modal="true" [attr.aria-label]="titre" (click)="$event.stopPropagation()">
        <div class="fenetre__entete">
          <h3>{{ titre }}</h3>
          <button type="button" class="fenetre__fermer" (click)="fermer.emit()" [attr.aria-label]="'Fermer' | t">×</button>
        </div>
        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class FenetreComponent implements OnInit, OnDestroy {
  @Input() titre = '';
  @Output() fermer = new EventEmitter<void>();

  constructor(private el: ElementRef<HTMLElement>) {}

  /** La fenetre est posee sur <body> : elle couvre tout l'ecran, quelle que soit la carte qui l'ouvre. */
  ngOnInit(): void {
    document.body.appendChild(this.el.nativeElement);
    document.body.classList.add('fenetre-ouverte');
  }

  ngOnDestroy(): void {
    this.el.nativeElement.remove();
    if (!document.querySelector('gj-fenetre')) {
      document.body.classList.remove('fenetre-ouverte');
    }
  }

  @HostListener('document:keydown.escape')
  echap(): void {
    this.fermer.emit();
  }
}
