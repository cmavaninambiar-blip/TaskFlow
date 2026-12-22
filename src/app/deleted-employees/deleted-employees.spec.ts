import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeletedEmployees } from './deleted-employees';

describe('DeletedEmployees', () => {
  let component: DeletedEmployees;
  let fixture: ComponentFixture<DeletedEmployees>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeletedEmployees],
    }).compileComponents();

    fixture = TestBed.createComponent(DeletedEmployees);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
