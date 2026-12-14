import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, InjectionToken } from '@angular/core';
import { Observable, of } from 'rxjs';

export type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Not marked';

export interface StudentRecord {
  id: number;
  name: string;
  email: string;
  grade: string;
  homeroom: string;
  attendance: AttendanceStatus;
  tone: string;
}

/** Set to an API origin such as https://api.example.com to use REST endpoints. */
export const STUDENT_API_BASE_URL = new InjectionToken<string>('STUDENT_API_BASE_URL');

const DEMO_STUDENTS: StudentRecord[] = [
  { id: 1, name: 'Olivia Chen', email: 'olivia.chen@student.edu', grade: 'Grade 8', homeroom: '8-A · Maya Patel', attendance: 'Present', tone: 'avatar-lilac' },
  { id: 2, name: 'Ethan Williams', email: 'ethan.w@student.edu', grade: 'Grade 6', homeroom: '6-B · Daniel Lewis', attendance: 'Present', tone: 'avatar-mint' },
  { id: 3, name: 'Amara Okafor', email: 'amara.o@student.edu', grade: 'Grade 9', homeroom: '9-C · Aisha Reed', attendance: 'Late', tone: 'avatar-peach' },
  { id: 4, name: 'Lucas Bennett', email: 'lucas.b@student.edu', grade: 'Grade 7', homeroom: '7-A · Marco Rivera', attendance: 'Present', tone: 'avatar-blue' },
  { id: 5, name: 'Sofia Martinez', email: 'sofia.m@student.edu', grade: 'Grade 8', homeroom: '8-B · Maya Patel', attendance: 'Absent', tone: 'avatar-yellow' },
];

@Injectable({ providedIn: 'root' })
export class StudentApiService {
  private readonly demoStudents = this.readDemoStudents();

  constructor(private readonly http: HttpClient, @Inject(STUDENT_API_BASE_URL) private readonly baseUrl: string) {}

  getStudents(): Observable<StudentRecord[]> {
    return this.baseUrl
      ? this.http.get<StudentRecord[]>(`${this.baseUrl}/students`)
      : of([...this.demoStudents]);
  }

  createStudent(student: Omit<StudentRecord, 'id'>): Observable<StudentRecord> {
    if (this.baseUrl) {
      return this.http.post<StudentRecord>(`${this.baseUrl}/students`, student);
    }

    const created = { ...student, id: Date.now() };
    this.demoStudents.unshift(created);
    this.persistDemoStudents();
    return of(created);
  }

  updateStudent(id: number, changes: Partial<StudentRecord>): Observable<StudentRecord | null> {
    if (this.baseUrl) return this.http.patch<StudentRecord>(`${this.baseUrl}/students/${id}`, changes);
    const index = this.demoStudents.findIndex((student) => student.id === id);
    if (index < 0) return of(null);
    this.demoStudents[index] = { ...this.demoStudents[index], ...changes };
    this.persistDemoStudents();
    return of(this.demoStudents[index]);
  }

  private readDemoStudents(): StudentRecord[] {
    try {
      const stored = localStorage.getItem('school-demo-students');
      if (stored) {
        const parsed = JSON.parse(stored) as StudentRecord[];
        if (Array.isArray(parsed)) return this.normalizeHomeroomTeachers(parsed);
      }
    } catch { /* Use the seed records when browser storage is unavailable. */ }
    return DEMO_STUDENTS.map((student) => ({ ...student }));
  }

  private normalizeHomeroomTeachers(students: StudentRecord[]): StudentRecord[] {
    const replacements: Record<string, string> = { 'Ms. Parker': 'Maya Patel', 'Mr. Lewis': 'Daniel Lewis', 'Ms. Reed': 'Aisha Reed', 'Mr. Rivera': 'Marco Rivera' };
    return students.map((student) => {
      const homeroom = student.homeroom.replace(/Ms\. Parker|Mr\. Lewis|Ms\. Reed|Mr\. Rivera/, (legacyName) => replacements[legacyName]);
      return { ...student, homeroom };
    });
  }

  private persistDemoStudents(): void {
    try { localStorage.setItem('school-demo-students', JSON.stringify(this.demoStudents)); } catch { /* Keep changes for this session. */ }
  }
}
