import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { WorkflowService } from './core/services/workflow.service';
import { TaskTitleColorPipe } from './task-title-color.pipe';
import { employees } from './employees';
import { validDate } from './workflow';

const emptyTask = { description: '', dueDate: '', assigneeId: '' };

@Component({
  imports: [TaskTitleColorPipe, DatePipe, FormField, MatButton],
  selector: 'app-queue-tasks',
  styleUrl: './queue-tasks.scss',
  templateUrl: './queue-tasks.html',
})
export class QueueTasks {
  readonly data = inject(WorkflowService);
  readonly queueId = input.required<string>();
  readonly index = input.required<number>();
  readonly employees = employees;
  readonly title = computed(() => this.data.taskTitle(this.queueId(), this.index()));
  readonly tasks = computed(() =>
    this.data
      .taskRows()
      .filter((task) => task.row.queueId === this.queueId() && task.index === this.index()),
  );
  readonly draft = signal({ ...emptyTask });
  readonly fields = form(this.draft, (path) => {
    required(path.description);
    required(path.dueDate);
    required(path.assigneeId);
  });
  readonly owner = computed(() =>
    employees.find((person) => person.id === this.draft().assigneeId),
  );
  readonly ready = computed(
    () =>
      this.fields().valid() && !!this.draft().description.trim() && validDate(this.draft().dueDate),
  );
  readonly message = signal('');

  create(event: Event) {
    event.preventDefault();
    if (!this.ready()) return;
    this.data.addTask(this.queueId(), this.index(), this.draft());
    this.fields().reset({ ...emptyTask });
    this.message.set('Task added.');
  }

  complete(id: string) {
    this.data.completeTask(id);
    this.message.set('Task marked as done.');
  }
}
