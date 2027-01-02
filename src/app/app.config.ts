import { provideRouter, withHashLocation } from '@angular/router';
import { Ledger } from './ledger';
import { CheckRun } from './check-run';
import { Organization } from './organization';
import { PaymentProcessing } from './payment-processing';
import { App } from './app';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      [
        { path: '', component: App },
        { path: 'items/:id', component: App },
        { path: 'ledger', component: Ledger },
        { path: 'check-run', component: CheckRun },
        { path: 'organization', component: Organization },
        { path: 'payment-processing', component: PaymentProcessing },
        { path: '**', redirectTo: '' },
      ],
      withHashLocation(),
    ),
  ],
};
