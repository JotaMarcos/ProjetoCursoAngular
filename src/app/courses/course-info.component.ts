import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  OnInit,
  ChangeDetectionStrategy
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { Course } from './course';
import { CourseService } from './course.service';

@Component({
  templateUrl: './course-info.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CourseInfoComponent implements OnInit {
  // Atribuído no ngOnInit: vazio no cadastro, ou vindo da API na edição.
  course!: Course;
  errorMessage = '';
  constructor(private activatedRoute: ActivatedRoute, private router: Router, private courseService: CourseService){}
  ngOnInit(): void {
    const id = this.activatedRoute.snapshot.paramMap.get('id');

    // Sem id na rota (/course/new): formulário vazio para cadastro.
    if (!id) {
      this.course = new Course();
      return;
    }

    this.courseService.retrieveById(Number(id)).subscribe({
      next: course => this.course = course,
      error: err => console.log('Error', err)
    });
  }

  save(): void {
    this.errorMessage = '';
    this.courseService.save(this.course).subscribe({
      next: () => this.router.navigate(['/courses']),
      // A API devolve "errors" (validação) ou "error" (permissão, código repetido).
      error: (error: HttpErrorResponse) =>
        this.errorMessage = error.error?.errors?.join(' ') ?? error.error?.error ?? 'Não foi possível salvar o curso.'
    });
  }

}
