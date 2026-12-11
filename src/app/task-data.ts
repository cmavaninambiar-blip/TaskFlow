import { Injectable } from '@angular/core';
import { Task } from './task';

@Injectable({
  providedIn: 'root'
})
export class TaskDataService {

  tasks: Task[] = [
    {
      id: 1,
      title: 'Complete Angular practical',
      status: 'Pending',
      priority: 'High'
    },
    {
      id: 2,
      title: 'Learn TypeScript',
      status: 'Completed',
      priority: 'Medium'
    },
    {
      id: 3,
      title: 'Build Task Management UI',
      status: 'In Progress',
      priority: 'High'
    }
  ];

  getTasks(): Task[] {
    return this.tasks;
  }
  markCompleted(id: number): void {
  const task = this.tasks.find(t => t.id === id);

  if (task) {
    task.status = 'Completed';
  }
}
addTask(task: Task): void {
  task.id = this.tasks.length > 0
    ? Math.max(...this.tasks.map(t => t.id)) + 1
    : 1;

  this.tasks.push(task);
}
updateTask(updatedTask: Task): void {
  const index = this.tasks.findIndex(t => t.id === updatedTask.id);

  if (index !== -1) {
    this.tasks[index] = updatedTask;
  }
}
}