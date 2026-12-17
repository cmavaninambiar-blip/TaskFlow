
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, ApiTask } from '../api';

@Component({
  selector: 'app-edit-task',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit-task.html',
  styleUrl: './edit-task.css',
})
export class EditTask implements OnInit {
  private apiService = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  taskId = 0;
  isLoading = signal(true);
  isSaving = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  taskForm = new FormGroup({
    title: new FormControl('', [
      Validators.required,
      Validators.minLength(3)
    ]),
    isCompleted: new FormControl(false, {
      nonNullable: true
    }),
    dueDate: new FormControl(''),
priority: new FormControl<'Low' | 'Medium' | 'High'>('Medium', Validators.required)
  });

  ngOnInit(): void {
    this.taskId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(this.taskId) || this.taskId <= 0) {
      this.errorMessage.set('Invalid task ID.');
      this.isLoading.set(false);
      return;
    }

    this.loadTask();
  }

  loadTask(): void {
    this.apiService.getTaskById(this.taskId).subscribe({
      next: task => {
        if (!task) {
          this.errorMessage.set('Task not found.');
          this.isLoading.set(false);
          return;
        }

        this.taskForm.patchValue({
          title: task.title,
          isCompleted: task.isCompleted,
          dueDate: task.dueDate?.split('T')[0] ?? '',
          priority: task.priority ?? 'Medium'
        });

        this.isLoading.set(false);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load task.');
        this.isLoading.set(false);
      }
    });
  }

  onSubmit(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const updatedTask: ApiTask = {
      id: this.taskId,
      title: this.taskForm.value.title!.trim(),
      isCompleted: this.taskForm.value.isCompleted!,
      dueDate: this.taskForm.value.dueDate || null,
      priority: this.taskForm.value.priority ?? 'Medium'
    };

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.apiService.updateTask(this.taskId, updatedTask).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.successMessage.set('Task updated successfully!');
        setTimeout(() => this.router.navigate(['/tasks']), 1000);
      },
      error: error => {
        console.error(error);
        this.isSaving.set(false);
        this.errorMessage.set('Unable to update task.');
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/tasks']);
  }
}
