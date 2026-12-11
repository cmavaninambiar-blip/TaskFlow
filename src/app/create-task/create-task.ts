
import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';

import { Router, RouterLink } from '@angular/router';
import { ApiService, ApiTask, AppUser } from '../api';
import { AuthService } from '../auth';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-create-task',
  imports: [ReactiveFormsModule, CommonModule, RouterLink],
  templateUrl: './create-task.html',
  styleUrl: './create-task.css',
})
export class CreateTask implements OnInit {

  successMessage = '';
  errorMessage = '';

  users: AppUser[] = [];
  isLoadingUsers = false;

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
    assignedToUserId: new FormControl<number | null>(null)
  });

  ngOnInit(): void {
    if (this.authService.isAdmin()) {
      this.loadUsers();
    }
  }

  loadUsers(): void {
    this.isLoadingUsers = true;

    this.apiService.getUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.isLoadingUsers = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Users API Error:', error);
        this.errorMessage = 'Unable to load users.';
        this.isLoadingUsers = false;
        this.cdr.detectChanges();
      }
    });
  }

  onSubmit(): void {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.taskForm.valid) {

      const newTask: ApiTask = {
        id: 0,
        title: this.taskForm.value.title ?? '',
        isCompleted: false,
        dueDate: this.taskForm.value.dueDate || null,
        assignedToUserId: this.authService.isAdmin()
          ? this.taskForm.value.assignedToUserId ?? null
          : null
      };

      this.apiService.addTask(newTask).subscribe({
        next: (response) => {
          console.log('Task Created:', response);
          this.successMessage = 'Task created successfully!';
          this.cdr.detectChanges();

          setTimeout(() => {
            this.router.navigate(['/tasks']);
          }, 1000);
        },
        error: (error) => {
          console.error('POST API Error:', error);
          this.errorMessage = 'Unable to create task!';
          this.cdr.detectChanges();
        }
      });
    }
  }
}
