import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Dashboard } from './dashboard';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../api';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  
  const mockApiService={
     getTasks:()=>of([]),
    getTaskTitles:()=>of([]),
    getCompletedTasks:()=>of([]),
    getTaskById:()=>of(undefined),
    getTaskWithErrorHandling:()=>of([]),
    deleteTask:()=>of(undefined)
  };
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers:[
        provideRouter([]),{
          provide:ApiService,
          usevaValue:mockApiService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
