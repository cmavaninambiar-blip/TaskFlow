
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

export interface AdminTaskResponse {
  taskId: number;
  task_Name: string;
  status: string | null;
  assignedTo: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private apiUrl = 'https://localhost:7255/api/Tasks';
  private authUrl = 'https://localhost:7255/api/Auth';
  private employeeUrl = 'https://localhost:7255/api/Employees';
  private projectUrl = 'https://localhost:7255/api/Projects';

  constructor(private http: HttpClient) {}

  getUsers(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(`${this.authUrl}/users`);
  }

  getTasks(): Observable<ApiTask[]> {
    return this.http.get<ApiTask[]>(this.apiUrl);
  }

  getAllTasksForAdmin(): Observable<ApiTask[]> {
    return this.getPaginatedTasksForAdmin().pipe(
      map(response => response.tasks)
    );
  }

  getPaginatedTasksForAdmin(
    pageNumber: number = 1,
    pageSize: number = 5,
    status?: string
  ): Observable<PaginatedTasksResponse> {

    let params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);

    if (status && status !== 'All') {
      params = params.set('status', status);
    }

    return this.http.get<{
      tasks: DatabaseTaskResponse[];
      totalRecords: number;
      pageNumber: number;
      pageSize: number;
      totalPages: number;
    }>(
      `${this.apiUrl}/admin/all-tasks`,
      { params }
    ).pipe(
      map(response => ({
        ...response,
        tasks: response.tasks.map(task => ({
          id: task.taskId,
          title: task.task_Name,
          isCompleted: task.status === 'Completed',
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
    sortOrder?: string
  ): Observable<PaginatedTasksResponse> {

    let params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);

    if (status && status !== 'All') {
      params = params.set('status', status);
    }

    if (sortBy) {
      params = params.set('sortBy', sortBy);
    }

    if (sortOrder) {
      params = params.set('sortOrder', sortOrder);
    }

    return this.http.get<{
      tasks: DatabaseTaskResponse[];
      totalRecords: number;
      pageNumber: number;
      pageSize: number;
      totalPages: number;
    }>(
      `${this.apiUrl}/database-tasks`,
      { params }
    ).pipe(
      map(response => ({
        ...response,
        tasks: response.tasks.map(task => ({
          id: task.taskId,
          title: task.task_Name,
          isCompleted: task.status === 'Completed',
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
      `${this.apiUrl}/${id}`,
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
}
