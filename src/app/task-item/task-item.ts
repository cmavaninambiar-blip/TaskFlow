
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Task } from '../task';


@Component({
  selector: 'app-task-item',
  imports: [RouterLink],
  templateUrl: './task-item.html',
  styleUrl: './task-item.css',
})
export class TaskItem {

  @Input() task!: Task;

  @Output() completeTask = new EventEmitter<number>();

  markCompleted() {
    this.completeTask.emit(this.task.id);
  }
}
