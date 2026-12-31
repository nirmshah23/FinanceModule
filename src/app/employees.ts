import roster from '../../public/data/employees.json';
import { Employee } from './core/models/employee';

export const employeeById = new Map<string, Employee>(roster.map((person) => [person.id, person]));
export function assigneeName(id?: string | null) {
  return id ? (employeeById.get(id)?.name ?? 'Unknown employee') : 'Unassigned';
}

export const employees = roster
  .map((person) => ({
    ...person,
    initials: person.name
      .split(' ')
      .map((part) => part[0])
      .join(''),
    manager: person.managerId ? employeeById.get(person.managerId)!.name : 'No manager',
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
