import { provideRouter, withHashLocation } from '@angular/router';
import { Organization } from './organization';
import { App } from './app';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      [
        { path: '', component: App },
        { path: 'items/:id', component: App },
        { path: 'organization', component: Organization },
        { path: '**', redirectTo: '' },
      ],
      withHashLocation(),
    ),
  ],
};
