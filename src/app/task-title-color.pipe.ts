import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'taskTitleColor' })
export class TaskTitleColorPipe implements PipeTransform {
  transform(title: string) {
    // Saved titles capture the goal result at creation time.
    if (title.endsWith(' | Met')) return 'var(--green)';
    if (title.endsWith(' | Not Met')) return 'var(--red)';
    return 'var(--muted)';
  }
}
