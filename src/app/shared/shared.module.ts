import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BadgePipe, FcfaPipe, FichierPipe, LibellePipe, NomPipe, TraductionPipe } from './pipes/pipes';
import { NotationFormComponent } from './components/notation-form.component';
import { MissionsComponent } from './components/missions.component';
import { ProjetsOuvertsComponent } from './components/projets-ouverts.component';
import { ProfilFormComponent } from './components/profil-form.component';
import { IconeComponent } from './components/icone.component';
import { DevisPrestataireComponent } from './components/devis-prestataire.component';
import { DevisProjetComponent } from './components/devis-projet.component';
import { ChantiersListeComponent } from './components/chantiers-liste.component';
import { ChantierDetailComponent } from './components/chantier-detail.component';
import { ReclamationsComponent } from './components/reclamations.component';
import { AnnuaireComponent } from './components/annuaire.component';
import { DocumentsChantierComponent } from './components/documents-chantier.component';
import { AccueilComponent } from './components/accueil.component';
import { FenetreComponent } from './components/fenetre.component';
import { HistoriqueDevisComponent } from './components/historique-devis.component';
import { SuivisComponent } from './components/suivis.component';
import { DemandeSuiviComponent } from './components/demande-suivi.component';

/** Elements partages par tous les modules de profil : pipes (traduction, FCFA...) et composants communs. */
const DECLARATIONS = [
  TraductionPipe, FcfaPipe, FichierPipe, NomPipe, LibellePipe, BadgePipe,
  NotationFormComponent, MissionsComponent, ProjetsOuvertsComponent, ProfilFormComponent, IconeComponent,
  DevisPrestataireComponent, DevisProjetComponent, ChantiersListeComponent, ChantierDetailComponent,
  ReclamationsComponent, AnnuaireComponent, DocumentsChantierComponent, AccueilComponent, FenetreComponent,
  HistoriqueDevisComponent, SuivisComponent, DemandeSuiviComponent
];

@NgModule({
  declarations: DECLARATIONS,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  exports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, ...DECLARATIONS]
})
export class SharedModule {}
