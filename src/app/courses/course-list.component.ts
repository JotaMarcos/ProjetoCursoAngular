import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  inject,
  OnInit,
  ChangeDetectionStrategy
} from '@angular/core';

import { AuthService } from '../auth/auth.service';
import { Course } from './course';
import { CourseService } from './course.service';

@Component({
  templateUrl: './course-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})

export class CourseListComponent implements OnInit {

  filteredCourses: Course[] = [];

  _courses: Course[] = [];

  _filterBy: string = '';

  errorMessage = '';

  readonly auth = inject(AuthService);

  constructor(private courseService: CourseService) { }

  ngOnInit(): void {
    this.retrieveAll();
  }

  retrieveAll(): void {
    this.courseService.retrieveAll().subscribe({
      next: courses => {
        this._courses = courses;
        this.applyFilter();
      },
      error: err => console.log('Error', err)
    });
  }

  confirmDelete(course: Course): void {
    if (window.confirm(`Excluir o curso "${course.name}"? Esta ação não pode ser desfeita.`)) {
      this.deleteById(course.id);
    }
  }

  deleteById(courseId: number): void {
    this.errorMessage = '';
    this.courseService.deleteById(courseId).subscribe({
      next: () => this.retrieveAll(),
      error: (error: HttpErrorResponse) => this.errorMessage = error.error?.error ?? 'Não foi possível excluir o curso.'
    });
  }


  set filter(value: string) {
    this._filterBy = value ?? '';
    this.applyFilter();
  }

  get filter(): string {
      return this._filterBy;
  }

  private applyFilter(): void {
    const filterBy = this._filterBy.toLocaleLowerCase();
    this.filteredCourses = this._courses.filter((course: Course) => (course.name ?? '').toLocaleLowerCase().includes(filterBy));
  }

}
