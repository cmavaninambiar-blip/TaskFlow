import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { ApiService } from '../api';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  imports: [CommonModule],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {

  private apiService = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  openTasks(status?: string): void {
    if (status) {
      this.router.navigate(['/tasks'], {
        queryParams: { status }
      });
    } else {
      this.router.navigate(['/tasks']);
    }
  }

  totalTasks = 0;
  pendingTasks = 0;
  completedTasks = 0;
  overdueTasks: number | string = 'N/A';

  totalEmployees = 0;
  totalProjects = 0;

  isLoading = false;
  errorMessage = '';

  openEmployees(): void {
  this.router.navigate(['/employees']);
}

openProjects(): void {
  this.router.navigate(['/projects']);
}

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.apiService.getAdminDashboardSummary().subscribe({

      next: (summary) => {
        this.totalTasks = summary.totalTasks;
        this.pendingTasks = summary.pendingTasks;
        this.completedTasks = summary.completedTasks;
        this.overdueTasks = summary.overdueTasks;

        this.totalEmployees = summary.totalEmployees;
        this.totalProjects = summary.totalProjects;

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