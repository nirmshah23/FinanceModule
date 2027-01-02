import { Component, computed, inject, viewChild } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { MatButton } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { map } from 'rxjs';
import { WorkflowService } from './core/services/workflow.service';
import { periods } from './workflow';

@Component({
  selector: 'app-root',
  imports: [
    MatButton,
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
  private readonly snack = inject(MatSnackBar);
  readonly busy = this.data.busy;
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
  async reset() {
    if (!confirm(
      'Reset all demo data in this browser? This restores claims, revenue, ledger, vouchers and sample tasks. You will lose edits, goals, added tasks, arrivals, batches and payments.',
    )) return;

    await this.data.reset();
    if (this.data.warning()) {
      this.snack.open('Could not reset demo data. Check browser storage and try again.', 'Dismiss');
      return;
    }
    // Reopen the current route with fresh service caches and no stale selections.
    window.location.reload();
  }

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
