import { Component, computed, inject, viewChild } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { map } from 'rxjs';
import { WorkflowService } from './core/services/workflow.service';
import { periods } from './workflow';

@Component({
  selector: 'app-root',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatSidenav,
    MatSidenavContainer,
    MatSidenavContent,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly data = inject(WorkflowService);
  readonly period = this.data.period;
  readonly periods = periods;
  readonly board = this.data.board;
  readonly compact = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 960px)')
      .pipe(map((state) => state.matches)),
    { requireSync: true },
  );
  private readonly router = inject(Router);
  readonly overview = computed(() =>
    this.router.lastSuccessfulNavigation()?.finalUrl?.toString() === '/',
  );
  private readonly content = viewChild(MatSidenavContent);
  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        const element = this.content()?.getElementRef().nativeElement;
        if (element) {
          element.scrollTop = 0;
          if (event.id > 1) element.focus({ preventScroll: true });
        }
      }
    });
  }
}
