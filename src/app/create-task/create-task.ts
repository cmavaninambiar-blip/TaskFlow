
import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';

import { Router, RouterLink } from '@angular/router';
import { ApiService, ApiTask, AppUser, Project } from '../api';
import { AuthService } from '../auth';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-create-task',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './create-task.html',
  styleUrl: './create-task.css',
})
export class CreateTask implements OnInit {

  successMessage = '';
  errorMessage = '';
  usersErrorMessage = '';
  projectsErrorMessage = '';

  users: AppUser[] = [];
  projects: Project[] = [];

  isLoadingUsers = false;
  isLoadingProjects = false;
  isSubmitting = false;

  constructor(
    private apiService: ApiService,
    public authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  taskForm = new FormGroup({
    title: new FormControl('', [
      Validators.required,
      Validators.minLength(3)
    ]),
    dueDate: new FormControl(''),
    assignedToUserId: new FormControl<number | null>(null),
    pro_Id: new FormControl<number | null>(null),
    priority: new FormControl<'Low' | 'Medium' | 'High'>(
      'Medium',
      Validators.required
    )
  });

  ngOnInit(): void {
    if (this.authService.isAdmin()) {
      this.loadUsers();
      this.loadProjects();
    }
  }

  loadUsers(): void {
    this.isLoadingUsers = true;
    this.usersErrorMessage = '';

    // Only employees linked to an existing login account
    // are available for task assignment.
    this.apiService.getEmployees().subscribe({
      next: (employees) => {

        this.users = employees
          .filter(employee => employee.userId !== null && employee.userId !== undefined)
          .map(employee => ({
            userId: employee.userId!,
            fullName: employee.userName || employee.emp_Name,
            email: employee.email || ''
          }));

        this.isLoadingUsers = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Employee accounts API Error:', error);
        this.usersErrorMessage =
          'Unable to load employee login accounts. Please try again.';
        this.isLoadingUsers = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadProjects(): void {
    this.isLoadingProjects = true;
    this.projectsErrorMessage = '';

    this.apiService.getProjects().subscribe({
      next: (projects) => {
        this.projects = projects;
        this.isLoadingProjects = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Projects API Error:', error);
        this.projectsErrorMessage = 'Unable to load projects. Please try again.';
        this.isLoadingProjects = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSubmit(): void {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    if (this.isSubmitting) {
      return;
    }

    const newTask: ApiTask = {
      id: 0,
      title: this.taskForm.value.title ?? '',
      isCompleted: false,
      status: 'Pending',
      dueDate: this.taskForm.value.dueDate || null,
      priority: this.taskForm.value.priority ?? 'Medium',
      pro_Id: this.authService.isAdmin()
        ? this.taskForm.value.pro_Id ?? null
        : null,
      assignedToUserId: this.authService.isAdmin()
        ? this.taskForm.value.assignedToUserId ?? null
        : null
    };

    this.isSubmitting = true;

    this.apiService.addTask(newTask).subscribe({
      next: (response) => {
        console.log('Task Created:', response);
        this.successMessage = 'Task created successfully!';

        this.isSubmitting = false;
        this.cdr.detectChanges();

        setTimeout(() => {
          this.router.navigate(['/tasks']);
        }, 1000);
      },
      error: (error) => {
        console.error('POST API Error:', error);

        if (error.status === 409) {
          this.errorMessage = 'Task name already exists. Please choose a different name.';
        } else {
          this.errorMessage =
            error.error?.message ||
            error.error ||
            'Unable to create task. Please try again.';
        }

        this.isSubmitting = false;
        this.cdr.detectChanges();
      }
    });
  }
}
