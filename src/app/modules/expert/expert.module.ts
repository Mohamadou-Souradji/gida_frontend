import { SuivisComponent } from '../../shared/components/suivis.component';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { ChantiersListeComponent } from '../../shared/components/chantiers-liste.component';
import { ChantierDetailComponent } from '../../shared/components/chantier-detail.component';
import { AnnuaireComponent } from '../../shared/components/annuaire.component';
import { ProjetsOuvertsComponent } from '../../shared/components/projets-ouverts.component';
import { ProfilExpertComponent } from './pages/profil-expert.component';
import { PropositionsComponent } from './pages/propositions.component';

/** ExpertModule - Profil Ingenieur / Architecte, lazy-loaded. */
@NgModule({
  declarations: [ProfilExpertComponent, PropositionsComponent],
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: PropositionsComponent },
      { path: 'profil', component: ProfilExpertComponent },
      { path: 'projets', component: ProjetsOuvertsComponent },
      { path: 'suivis', component: SuivisComponent },
      { path: 'chantiers', component: ChantiersListeComponent },
      { path: 'chantiers/:id', component: ChantierDetailComponent },
      { path: 'annuaire', component: AnnuaireComponent }
    ])
  ]
})
export class ExpertModule {}
