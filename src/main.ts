import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { AppComponent } from './app/app';
import { STUDENT_API_BASE_URL } from './app/services/student-api.service';

bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(),
    // Leave blank for the built-in hardcoded demo backend; set an API origin to connect a REST service.
    { provide: STUDENT_API_BASE_URL, useValue: '' },
  ],
})
  .catch((error: unknown) => console.error(error));
