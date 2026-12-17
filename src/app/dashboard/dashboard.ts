
import { Component, OnInit, inject,ChangeDetectorRef } from '@angular/core';
import { ApiService } from '../api';
import { CommonModule } from '@angular/common';

@Component({
  imports: [CommonModule],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {

  private apiService = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  totalTasks = 0;
  pendingTasks = 0;
  completedTasks = 0;
  overdueTasks: number | string = 'N/A';

  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.apiService.getAllTasksForAdmin().subscribe({

      next: (tasks) => {
        console.log('Dashboard tasks:', tasks);
        this.totalTasks = tasks.length;

        this.completedTasks = tasks.filter(
          task => task.isCompleted
        ).length;

        this.pendingTasks = tasks.filter(
          task => !task.isCompleted
        ).length;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        this.overdueTasks = tasks.filter(task => {

          if (task.isCompleted || !task.dueDate) {
            return false;
          }

          const dueDate = new Date(task.dueDate);
          dueDate.setHours(0, 0, 0, 0);

          return dueDate < today;
        }).length;

        this.isLoading = false;
        this.cdr.detectChanges();
      },

      error: (error) => {

        console.error('Dashboard loading error:', error);

        this.errorMessage = 'Unable to load dashboard data. Please try again.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }

    });
  }
}
