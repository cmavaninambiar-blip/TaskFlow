
import { Component, OnInit, inject, signal, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

import { ApiService, ApiTask } from '../api';
import { AuthService } from '../auth';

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
  private authService = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  task = signal<ApiTask | null>(null);
  isLoading = signal(true);
  errorMessage = signal('');

  isAdmin = this.authService.isAdmin();

  private taskId = 0;

  ngOnInit(): void {
    this.taskId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadTask();
  }

  loadTask(): void {
    this.errorMessage.set('');
    this.task.set(null);

    if (!this.taskId || !Number.isInteger(this.taskId)) {
      this.errorMessage.set('Invalid task ID.');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);

    const taskRequest = this.isAdmin
      ? this.apiService.getAdminTaskById(this.taskId)
      : this.apiService.getTasks().pipe(
          map(tasks => tasks.find(task => task.id === this.taskId) ?? null)
        );

    taskRequest
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: selectedTask => {
          if (selectedTask) {
            this.task.set(selectedTask);
          } else {
            this.errorMessage.set('Task not found.');
          }

          this.isLoading.set(false);
        },

        error: error => {
          console.error('Task Details API Error:', error);

          this.errorMessage.set(
            'Unable to load task details. Please try again.'
          );

          this.isLoading.set(false);
        }
      });
  }

  goBack(): void {
    this.router.navigate(['/tasks']);
  }
}
