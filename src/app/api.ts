
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  Observable,
  map,
  switchMap,
  of,
  catchError,
  throwError
} from 'rxjs';

export interface ApiTask {
  id: number;
  title: string;
  isCompleted: boolean;
  dueDate: string | null;
  priority?: 'Low' | 'Medium' | 'High';
  assignedToUserId?: number | null;
  assignedTo?: string | null;
}

export interface PaginatedTasksResponse {
  tasks: ApiTask[];
  totalRecords: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface DatabaseTaskResponse {
  taskId: number;
  task_Name: string;
  emp_Id?: number | null;
  pro_Id?: number | null;
  status: string | null;
  assignedTo?: string | null;
  dueDate: string | null;
  priority: 'Low' | 'Medium' | 'High' | null;
}

export interface PaginatedDatabaseTasksResponse {
  tasks: DatabaseTaskResponse[];
  totalRecords: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface AppUser {
  userId: number;
  fullName: string;
  email: string;
}

export interface Employee {
  emp_Id: number;
  emp_Name: string;
  age: number | null;
  designation: string | null;
}

export interface CreateEmployee {
  emp_Name: string;
  age: number | null;
  designation: string | null;
}

export interface Project {
  pro_Id: number;
  pro_Name: string;
  startDate: string | null;
  endDate: string | null;
}

export interface CreateProject {
  pro_Name: string;
  startDate: string | null;
  endDate: string | null;
}

export interface PaginatedProjectsResponse {
  projects: Project[];
  totalRecords: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminTaskResponse {
  taskId: number;
  task_Name: string;
  status: string | null;
  assignedTo: string | null;
}

export interface DashboardSummary {
  totalTasks: number;
  pendingTasks: number;
  completedTasks: number;
  overdueTasks: number;
  totalEmployees: number;
  totalProjects: number;
}

export interface ImportResult {
  imported: number;
  skipped: number;
  failed: number;
  errors: string[];
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private apiUrl = 'https://localhost:7255/api/Tasks';
  private authUrl = 'https://localhost:7255/api/Auth';
  private employeeUrl = 'https://localhost:7255/api/Employees';
  private projectUrl = 'https://localhost:7255/api/Projects';
  private importUrl = 'https://localhost:7255/api/Import';

  constructor(private http: HttpClient) {}

  getUsers(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(`${this.authUrl}/users`);
  }

  importEmployees(employees: CreateEmployee[]): Observable<ImportResult> {
    return this.http.post<ImportResult>(
      `${this.importUrl}/employees`,
      employees
    );
  }

  importProjects(projects: CreateProject[]): Observable<ImportResult> {
    return this.http.post<ImportResult>(
      `${this.importUrl}/projects`,
      projects
    );
  }

  importTasks(tasks: {
    task_Name: string;
    emp_Id: number | null;
    pro_Id: number | null;
    status: string;
    dueDate: string | null;
    priority: string;
    assignedToUserId: number | null;
  }[]): Observable<ImportResult> {
    return this.http.post<ImportResult>(
      `${this.importUrl}/tasks`,
      tasks
    );
  }

  getTasks(): Observable<ApiTask[]> {
    return this.http.get<ApiTask[]>(this.apiUrl);
  }

  getAllTasksForAdmin(): Observable<ApiTask[]> {
    return this.getPaginatedTasksForAdmin().pipe(
      map(response => response.tasks)
    );
  }

  getAdminDashboardSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(
      `${this.apiUrl}/admin/dashboard-summary`
    );
  }

  getPaginatedTasksForAdmin(
    pageNumber: number = 1,
    pageSize: number = 5,
    status?: string,
    search?: string
  ): Observable<PaginatedTasksResponse> {

    let params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);

    if (status && status.toLowerCase() !== 'all') {
      params = params.set('status', status);
    }

    if (search?.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<PaginatedDatabaseTasksResponse>(
      `${this.apiUrl}/admin/all-tasks`,
      { params }
    ).pipe(
      map(response => ({
        ...response,
        tasks: response.tasks.map(task => ({
          id: task.taskId,
          title: task.task_Name,
          isCompleted: task.status?.trim().toLowerCase() === 'completed',
          dueDate: task.dueDate,
          priority: task.priority ?? undefined,
          assignedTo: task.assignedTo
        }))
      }))
    );
  }

  getPaginatedTasksForUser(
    pageNumber: number = 1,
    pageSize: number = 5,
    status?: string,
    sortBy?: string,
    sortOrder?: string,
    search?: string
  ): Observable<PaginatedTasksResponse> {

    let params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);

    if (status && status.toLowerCase() !== 'all') {
      params = params.set('status', status);
    }

    if (sortBy) {
      params = params.set('sortBy', sortBy);
    }

    if (sortOrder) {
      params = params.set('sortOrder', sortOrder);
    }

    if (search?.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<PaginatedDatabaseTasksResponse>(
      `${this.apiUrl}/database-tasks`,
      { params }
    ).pipe(
      map(response => ({
        ...response,
        tasks: response.tasks.map(task => ({
          id: task.taskId,
          title: task.task_Name,
          isCompleted: task.status?.trim().toLowerCase() === 'completed',
          dueDate: task.dueDate,
          priority: task.priority ?? undefined,
          assignedTo: task.assignedTo ?? null
        }))
      }))
    );
  }

  addTask(task: ApiTask): Observable<ApiTask> {
    return this.http.post<ApiTask>(this.apiUrl, task);
  }

  updateTask(id: number, task: ApiTask): Observable<string> {
    return this.http.put(
      `${this.apiUrl}/database-tasks/${id}`,
      task,
      { responseType: 'text' }
    );
  }

  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getTaskTitles(): Observable<string[]> {
    return this.getTasks().pipe(
      map(tasks => tasks.map(task => task.title))
    );
  }

  getCompletedTasks(): Observable<ApiTask[]> {
    return this.getTasks().pipe(
      map(tasks => tasks.filter(task => task.isCompleted))
    );
  }

  getTaskById(id: number): Observable<ApiTask | undefined> {
    return of(id).pipe(
      switchMap(taskId =>
        this.getTasks().pipe(
          map(tasks => tasks.find(task => task.id === taskId))
        )
      )
    );
  }

  getTasksWithErrorHandling(): Observable<ApiTask[]> {
    return this.getTasks().pipe(
      catchError(error => {
        console.error('API Error:', error);
        return throwError(() => new Error('Unable to load tasks'));
      })
    );
  }

  getEmployees(): Observable<Employee[]> {
    return this.http.get<Employee[]>(this.employeeUrl);
  }

  getDeletedEmployees(): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.employeeUrl}/deleted`);
  }

  restoreEmployee(id: number): Observable<string> {
    return this.http.put(
      `${this.employeeUrl}/${id}/restore`,
      {},
      { responseType: 'text' }
    );
  }

  addEmployee(employee: CreateEmployee): Observable<any> {
    return this.http.post<any>(this.employeeUrl, employee);
  }

  updateEmployee(id: number, employee: CreateEmployee): Observable<string> {
    return this.http.put(
      `${this.employeeUrl}/${id}`,
      employee,
      { responseType: 'text' }
    );
  }

  deleteEmployee(id: number): Observable<string> {
    return this.http.delete(
      `${this.employeeUrl}/${id}`,
      { responseType: 'text' }
    );
  }

  getProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(this.projectUrl);
  }

  getDeletedProjects(
    pageNumber: number = 1,
    pageSize: number = 5,
    search?: string
  ): Observable<PaginatedProjectsResponse> {

    let params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);

    if (search?.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<PaginatedProjectsResponse>(
      `${this.projectUrl}/deleted`,
      { params }
    );
  }

  restoreProject(id: number): Observable<string> {
    return this.http.put(
      `${this.projectUrl}/${id}/restore`,
      {},
      { responseType: 'text' }
    );
  }

  addProject(project: CreateProject): Observable<string> {
    return this.http.post(
      this.projectUrl,
      project,
      { responseType: 'text' }
    );
  }

  updateProject(id: number, project: CreateProject): Observable<string> {
    return this.http.put(
      `${this.projectUrl}/${id}`,
      project,
      { responseType: 'text' }
    );
  }

  deleteProject(id: number): Observable<string> {
    return this.http.delete(
      `${this.projectUrl}/${id}`,
      { responseType: 'text' }
    );
  }

  getDeletedTasks(
    pageNumber: number = 1,
    pageSize: number = 5,
    search?: string
  ): Observable<PaginatedDatabaseTasksResponse> {

    let params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);

    if (search?.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<PaginatedDatabaseTasksResponse>(
      `${this.apiUrl}/deleted`,
      { params }
    );
  }

  restoreTask(id: number): Observable<string> {
    return this.http.put(
      `${this.apiUrl}/${id}/restore`,
      {},
      { responseType: 'text' }
    );
  }
}
