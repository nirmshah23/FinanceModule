import { materialTable } from './material-table';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, output, signal, TemplateRef } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog, MatDialogClose, MatDialogContent } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { WorkflowService } from './core/services/workflow.service';
import { TaskTitleColorPipe } from './task-title-color.pipe';
import { employees } from './employees';
import { DashboardActions, downloadCounts } from './dashboard-actions';
import { dueRanges, Metric, reportingDate } from './workflow';

const columns = [...dueRanges, 'Total'] as const;
type Column = (typeof columns)[number];
type TaskRow = ReturnType<WorkflowService['taskRows']>[number];

function summary(id: string, name: string, team: string, tasks: TaskRow[]) {
  const cells = columns.map((label) => ({
    label,
    tasks: label === 'Total' ? tasks : tasks.filter((task) => task.status === label),
  }));
  const priority = cells.findIndex((cell) => cell.tasks.length > 0);
  return { id, name, team, cells, priority: priority < 0 ? columns.length : priority };
}

@Component({
  selector: 'app-task-dashboard',
  imports: [
    ...materialTable,
    TaskTitleColorPipe,
    DashboardActions,
    DatePipe,
    MatButton,
    MatDialogClose,
    MatDialogContent,
  ],
  templateUrl: './task-dashboard.html',
  styleUrl: './task-dashboard.scss',
})
export class TaskDashboard {
  readonly data = inject(WorkflowService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly openTasks = output<{ row: Metric; index: number }>();
  readonly share = output<string>();
  readonly refreshing = signal(false);
  readonly reportingDate = reportingDate;
  readonly employees = employees;
  readonly columns = columns;
  readonly workflow = signal('');
  readonly assignee = signal('');
  readonly scopeLabel = computed(() => {
    const workflow = this.data.board().cards.find((card) => card.id === this.workflow());
    const person = employees.find((employee) => employee.id === this.assignee());
    return [workflow?.name ?? 'All workflows', person?.name ?? 'All assignees'].join(' · ');
  });
  readonly scoped = computed(() =>
    this.data
      .taskRows()
      .filter(
        (task) =>
          !task.done &&
          (!this.workflow() || task.workflow === this.workflow()) &&
          (!this.assignee() || task.assigneeId === this.assignee()),
      ),
  );
  readonly rows = computed(() => {
    const tasks = this.scoped();
    const people = employees.filter((person) => !this.assignee() || person.id === this.assignee());
    return [
      ...people.map((person) =>
        summary(
          person.id,
          person.name,
          person.team,
          tasks.filter((task) => task.assigneeId === person.id),
        ),
      ).sort((a, b) => a.priority - b.priority),
      summary('total', 'Total', '', tasks),
    ];
  });

  download() {
    downloadCounts('Open Tasks - ' + this.scopeLabel(), [
      ['Assignee', 'Team', ...columns],
      ...this.rows().map((row) => [row.name, row.team, ...row.cells.map((cell) => cell.tasks.length)]),
    ]);
  }
  async refresh() {
    this.refreshing.set(true);
    let message = 'Could not refresh tasks. Current tasks are unchanged.';
    try {
      if (await this.data.refreshTasks()) message = 'Open tasks refreshed';
    } catch {
      // Keep the current task list available if local storage cannot be read.
    } finally {
      this.refreshing.set(false);
      this.snack.open(this.data.warning() || message, 'Dismiss', { duration: 3000 });
    }
  }

  private readonly selection = signal<{ id: string; column: Column } | null>(null);
  readonly detail = computed(() => {
    const selection = this.selection();
    if (!selection) return null;
    const row = this.rows().find((row) => row.id === selection.id);
    const cell = row?.cells.find((cell) => cell.label === selection.column);
    return row && cell ? { name: row.id === 'total' ? 'Selected assignees' : row.name, ...cell } : null;
  });
  show(panel: TemplateRef<unknown>, id: string, column: Column) {
    this.selection.set({ id, column });
    this.dialog.open(panel, {
      position: { right: '0' },
      width: '680px',
      maxWidth: '100vw',
      height: '100dvh',
      ariaLabel: 'Open tasks',
      panelClass: 'drawer',
    });
  }
  async complete(id: string) {
    await this.data.completeTask(id);
    this.snack.open(this.data.warning() || 'Task marked as done', 'Dismiss', { duration: 3000 });
  }
}
