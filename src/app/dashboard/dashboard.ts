
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef,
  DestroyRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ApiService,
  DashboardTask,
  PriorityCount
} from '../api';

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
  private destroyRef = inject(DestroyRef);

  totalTasks = 0;
  pendingTasks = 0;
  inProgressTasks = 0;
  completedTasks = 0;
  overdueTasks: number | string = 'N/A';
  totalEmployees = 0;
  totalProjects = 0;

  dueSoonTasks: DashboardTask[] = [];
  recentTasks: DashboardTask[] = [];
  priorityCounts: PriorityCount[] = [];

  isLoading = false;
  errorMessage = '';

  readonly statusChart = [
    { label: 'Pending', color: 'pending', count: 0 },
    { label: 'In Progress', color: 'in-progress', count: 0 },
    { label: 'Completed', color: 'completed', count: 0 }
  ];

  get maxPriorityCount(): number {
    return Math.max(1, ...this.priorityCounts.map(item => item.count));
  }

  openTasks(status?: string): void {
    if (status) {
      this.router.navigate(['/tasks'], {
        queryParams: { status }
      });
    } else {
      this.router.navigate(['/tasks']);
    }
  }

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

    this.apiService.getAdminDashboardSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: summary => {
          this.totalTasks = summary.totalTasks;
          this.pendingTasks = summary.pendingTasks;
          this.inProgressTasks = summary.inProgressTasks;
          this.completedTasks = summary.completedTasks;
          this.overdueTasks = summary.overdueTasks;
          this.totalEmployees = summary.totalEmployees;
          this.totalProjects = summary.totalProjects;

          this.statusChart[0].count = this.pendingTasks;
          this.statusChart[1].count = this.inProgressTasks;
          this.statusChart[2].count = this.completedTasks;

          this.loadDashboardDetails();
        },
        error: error => {
          console.error('Dashboard summary error:', error);
          this.errorMessage =
            'Unable to load dashboard data. Please try again.';
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      });
  }

  private loadDashboardDetails(): void {
    this.apiService.getAdminDashboardDetails()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: details => {
          this.dueSoonTasks = details.dueSoonTasks ?? [];
          this.recentTasks = details.recentTasks ?? [];
          this.priorityCounts = details.priorityCounts ?? [];

          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: error => {
          console.error('Dashboard details error:', error);
          this.errorMessage =
            'Unable to load dashboard details. Please try again.';
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      });
  }

  getStatusWidth(count: number): number {
    if (this.totalTasks === 0) return 0;
    return (count / this.totalTasks) * 100;
  }

  getPriorityWidth(count: number): number {
    return (count / this.maxPriorityCount) * 100;
  }
}
