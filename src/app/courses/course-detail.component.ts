import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';

import { AuthService } from '../auth/auth.service';
import { Course, durationLabel, Enrollment, Lesson, lessonDurationLabel, levelLabel, studentsLabel } from './course';
import { CourseService } from './course.service';
import { EnrollmentService } from './enrollment.service';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** Página pública do curso, com a matrícula gratuita para quem está logado. */
@Component({
  templateUrl: './course-detail.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CourseDetailComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly courseService = inject(CourseService);
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly levelLabel = levelLabel;
  readonly lessonDurationLabel = lessonDurationLabel;
  readonly durationLabel = durationLabel;
  readonly studentsLabel = studentsLabel;

  course: Course | null = null;
  enrollment: Enrollment | null = null;
  loadError = '';
  enrolling = false;
  message = '';
  errorMessage = '';

  lessons: Lesson[] = [];
  currentLesson: Lesson | null = null;
  playerUrl: SafeResourceUrl | null = null;
  lessonsError = '';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.courseService.retrieveById(id).subscribe({
      next: course => {
        this.course = course;
        if (course.source) {
          this.loadLessons(id);
        }
      },
      error: (error: HttpErrorResponse) =>
        this.loadError = error.status === 404 ? 'Curso não encontrado. Ele pode ter sido removido do catálogo.' : 'Não foi possível carregar o curso. Tente de novo.'
    });
    void this.auth.ensureLoaded().then(() => {
      if (this.auth.user()) {
        this.enrollmentService.mine().subscribe({
          next: enrollments => this.enrollment = enrollments.find(item => item.course.id === id) ?? null,
          error: () => this.enrollment = null
        });
      }
    });
  }

  play(lesson: Lesson): void {
    // Só ids no formato do YouTube viram endereço do player; nada vindo da API entra cru no iframe.
    if (!VIDEO_ID.test(lesson.videoId)) {
      return;
    }
    this.currentLesson = lesson;
    this.playerUrl = this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube-nocookie.com/embed/${lesson.videoId}?rel=0`);
  }

  private loadLessons(id: number): void {
    this.courseService.lessons(id).subscribe({
      next: lessons => {
        this.lessons = lessons.filter(lesson => VIDEO_ID.test(lesson.videoId));
        if (this.lessons.length) {
          this.play(this.lessons[0]!);
        } else {
          this.lessonsError = 'As aulas deste curso não estão disponíveis agora.';
        }
      },
      error: () => this.lessonsError = 'Não foi possível carregar as aulas. Tente de novo.'
    });
  }

  enroll(): void {
    if (!this.course || this.enrolling) {
      return;
    }
    this.enrolling = true;
    this.errorMessage = '';
    this.enrollmentService.enroll(this.course.id).subscribe({
      next: enrollment => {
        this.enrolling = false;
        this.enrollment = enrollment;
        this.course = enrollment.course;
        this.message = 'Matrícula feita! O curso está em "Meus cursos".';
      },
      error: (error: HttpErrorResponse) => {
        this.enrolling = false;
        this.errorMessage = error.error?.error ?? 'Não foi possível fazer a matrícula. Tente de novo.';
      }
    });
  }
}
