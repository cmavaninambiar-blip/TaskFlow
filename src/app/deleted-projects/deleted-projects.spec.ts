import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeletedProjects } from './deleted-projects';

describe('DeletedProjects', () => {
  let component: DeletedProjects;
  let fixture: ComponentFixture<DeletedProjects>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeletedProjects],
    }).compileComponents();

    fixture = TestBed.createComponent(DeletedProjects);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
