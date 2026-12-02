import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { Course } from './course';
import { CourseService } from './course.service';

describe('CourseService', () => {
  const url = `${environment.apiUrl}/courses`;
  let service: CourseService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()]
    });
    service = TestBed.inject(CourseService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('search envia texto e página como query string', () => {
    service.search(' angular ', 2, 12).subscribe(page => expect(page.total).toBe(13));
    const req = http.expectOne(request => request.url === url);
    expect(req.request.method).toBe('GET');
    expect(req.request.urlWithParams).toBe(`${url}?page=2&pageSize=12&q=angular`);
    req.flush({ items: [{ id: 1 }], total: 13, page: 2, pageSize: 12 });
  });

  it('search sem texto não envia "q"', () => {
    service.search('  ', 1, 12).subscribe();
    const req = http.expectOne(request => request.url === url);
    expect(req.request.params.has('q')).toBe(false);
    req.flush({ items: [], total: 0, page: 1, pageSize: 12 });
  });

  it('save usa PUT quando o curso tem id', () => {
    service.save({ id: 3, name: 'x' } as Course).subscribe();
    const req = http.expectOne(`${url}/3`);
    expect(req.request.method).toBe('PUT');
    req.flush({});
  });

  it('save usa POST quando o curso não tem id', () => {
    service.save({ name: 'x' } as Course).subscribe();
    const req = http.expectOne(url);
    expect(req.request.method).toBe('POST');
    req.flush({});
  });

  it('deleteById faz DELETE', () => {
    service.deleteById(2).subscribe();
    const req = http.expectOne(`${url}/2`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
