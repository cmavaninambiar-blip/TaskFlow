
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, ApiTask } from '../api';

@Component({
  selector: 'app-task-detail',
  imports: [CommonModule, RouterLink],
  templateUrl: './task-detail.html',
  styleUrl: './task-detail.css',
})
export class TaskDetail implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private apiService = inject(ApiService);

  task = signal<ApiTask | null>(null);
  isLoading = signal(true);
  errorMessage = signal('');

  private taskId = 0;

  ngOnInit(): void {
    this.taskId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadTask();
  }

  loadTask(): void {

    this.errorMessage.set('');
    this.task.set(null);

    if (!this.taskId || isNaN(this.taskId)) {
      this.errorMessage.set('Invalid task ID.');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);

    this.apiService.getTasks().subscribe({

      next: (tasks) => {
        const selectedTask = tasks.find(t => t.id === this.taskId);

        if (selectedTask) {
          this.task.set(selectedTask);
        } else {
          this.errorMessage.set('Task not found.');
        }

        this.isLoading.set(false);
      },

      error: (error) => {
        console.error('Task Details API Error:', error);
        this.errorMessage.set('Unable to load task details. Please try again.');
        this.isLoading.set(false);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/tasks']);
  }
}
