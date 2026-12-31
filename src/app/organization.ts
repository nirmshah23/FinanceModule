import { Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { WorkflowService } from './core/services/workflow.service';
import { employees } from './employees';

@Component({
  imports: [MatButton],
  styleUrl: './organization.scss',
  templateUrl: './organization.html',
})
export class Organization {
  readonly service = inject(WorkflowService);
  readonly counts = this.service.assignmentCounts;
  readonly total = employees.length;
  readonly director = employees.find((person) => !person.managerId)!;
  readonly branches = employees
    .filter((person) => person.managerId === this.director.id)
    .map((manager) => ({
      manager,
      reports: employees.filter((person) => person.managerId === manager.id),
    }));
  readonly directory = signal(false);
  readonly search = signal('');
  readonly matches = computed(() => {
    const query = this.search().trim().toLowerCase();
    return employees.filter((person) =>
      [person.name, person.team, person.manager, person.title].some((value) =>
        value.toLowerCase().includes(query),
      ),
    );
  });
}
