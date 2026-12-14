import {Component, computed, signal, ViewEncapsulation } from '@angular/core';
import { AuthService, DemoUser, UserRole } from './services/auth.service';
import { StudentApiService, StudentRecord } from './services/student-api.service';
import { ProfileComponent } from './components/profile/profile';
import { SchoolStudentOverviewPageComponent } from './pages/school-student-overview/school-student-overview';
import { SchoolStaffOverviewPageComponent } from './pages/school-staff-overview/school-staff-overview';
import { SchoolRecordsPageComponent } from './pages/school-records-page/school-records-page';
import { SchoolSidebarComponent } from './components/school-sidebar/school-sidebar';

type SectionId = 'overview' | 'students' | 'teachers' | 'classes' | 'attendance' | 'timetable' | 'calendar' | 'messages' | 'fees' | 'reports' | 'profile';

interface PortalRow {
  id: number;
  name: string;
  email: string;
  primary: string;
  secondary: string;
  status: string;
  statusClass: string;
  tone: string;
}

interface CalendarEvent {
  id: number;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  category: 'Academic' | 'Campus' | 'Meeting' | 'Other';
}

interface CalendarDay {
  date: Date;
  key: string;
  inMonth: boolean;
  isToday: boolean;
  events: CalendarEvent[];
}

interface DemoNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  section: SectionId;
  read: boolean;
}

interface SchoolMessage { id: number; title: string; body: string; author: string; date: string; }

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ProfileComponent, SchoolStudentOverviewPageComponent, SchoolStaffOverviewPageComponent, SchoolRecordsPageComponent, SchoolSidebarComponent],
  templateUrl: './app.html',
  styleUrl: './app.css', encapsulation: ViewEncapsulation.None,
})
export class AppComponent {
 readonly self = this;
  constructor(private readonly studentApi: StudentApiService, private readonly auth: AuthService) {
    const user = this.auth.currentUser();
    this.currentUser.set(user);
    if (user) this.notifications.set(this.loadNotifications(user));
    if (user && user.role !== 'student') this.loadStudents();
  }

  readonly activeSection = signal<SectionId>('overview');
  readonly activeNavItem = signal<string | null>('overview');
  readonly currentUser = signal<DemoUser | null>(null);
  readonly showNotifications = signal(false);
  readonly notifications = signal<DemoNotification[]>([]);
  readonly unreadNotificationCount = computed(() => this.notifications().filter((notification) => !notification.read).length);
  readonly loginEmail = signal('');
  readonly loginPassword = signal('');
  readonly authError = signal('');
  readonly darkTheme = signal(true);
  readonly sidebarOpen = signal(false);
  readonly openAddStudent = signal(false);
  readonly search = signal('');
  readonly toast = signal('');
  readonly draftName = signal('');
  readonly draftEmail = signal('');
  readonly studentValidationAttempted = signal(false);
  readonly studentFormInvalid = computed(() => !this.draftName().trim() || !this.isValidEmail(this.draftEmail()));
  readonly studentValidationMessage = computed(() => !this.draftName().trim() && !this.draftEmail().trim() ? 'Enter a student name and email to continue.' : !this.draftName().trim() ? 'Enter a student name to continue.' : 'Enter a valid email address to continue.');
  readonly draftGrade = signal('Grade 6');
  readonly draftRoom = signal('6-B · Daniel Lewis');
  readonly openCalendarEditor = signal(false);
  readonly schoolMessages = signal<SchoolMessage[]>(this.loadSchoolMessages());
  readonly messageTitle = signal('');
  readonly messageBody = signal('');
  readonly openMessageEditor = signal(false);
  readonly openRecordEditor = signal(false);
  readonly recordEditorSection = signal<'teachers' | 'classes' | 'timetable'>('teachers');
  readonly recordEditorId = signal<number | null>(null);
  readonly recordName = signal('');
  readonly recordValidationAttempted = signal(false);
  readonly recordFormInvalid = computed(() => !this.recordName().trim() || !this.recordPrimary().trim() || (this.recordEditorSection() === 'teachers' ? !this.recordSecondary() : this.recordEditorSection() === 'classes' ? !this.recordSecondary() || !this.recordTertiary() : !this.recordSecondary() || !this.recordTeacher() || !this.recordTertiary()));
  readonly recordPrimary = signal('');
  readonly recordSecondary = signal('');
  readonly recordTertiary = signal('');
  readonly recordTeacher = signal('');
  readonly recordToDelete = signal<{ id: number; name: string } | null>(null);
  readonly editingCalendarEventId = signal<number | null>(null);
  readonly eventTitle = signal('');
  readonly eventDate = signal(this.formatCalendarDate(new Date()));
  readonly eventStartTime = signal('');
  readonly eventEndTime = signal('');
  readonly eventLocation = signal('');
  readonly eventCategory = signal<CalendarEvent['category']>('Campus');
  readonly calendarCursor = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  readonly selectedCalendarDate = signal(this.formatCalendarDate(new Date()));
  readonly calendarEvents = signal<CalendarEvent[]>(this.createDemoCalendarEvents());
  readonly calendarWeekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  private toastTimer?: ReturnType<typeof setTimeout>;

  readonly schoolMenu: { id: SectionId; icon: string; label: string; badge?: string; description: string; action: string }[] = [
    { id: 'overview', icon: '◫', label: 'Overview', description: 'Your campus at a glance.', action: 'Add student' },
    { id: 'students', icon: '♙', label: 'Students', badge: '1.2k', description: 'Manage student profiles, enrolments, and class assignments.', action: 'Add student' },
    { id: 'teachers', icon: '♧', label: 'Teachers', description: 'Your teaching team, staff directory, and faculty details.', action: 'Add teacher' },
    { id: 'classes', icon: '▦', label: 'Classes', description: 'Organize grade levels, homerooms, and learning groups.', action: 'Create class' },
    { id: 'attendance', icon: '✓', label: 'Attendance', badge: '12', description: 'Take, review, and save daily student attendance.', action: 'Save attendance' },
    { id: 'timetable', icon: '▤', label: 'Timetable', description: 'Lessons, rooms, and campus events for the week.', action: 'Edit timetable' },
    { id: 'fees', icon: '◈', label: 'Fees & billing', description: 'Tuition, payments, and outstanding balances.', action: 'Record payment' },
    { id: 'reports', icon: '⌁', label: 'Reports', description: 'School performance and term-by-term insights.', action: 'Export report' },
  ];
  readonly communityMenu: { id: SectionId; icon: string; label: string }[] = [
    { id: 'messages', icon: '▧', label: 'Messages' },
    { id: 'calendar', icon: '✳', label: 'Calendar' },
  ];
  readonly visibleSchoolMenu = computed(() => this.schoolMenu.filter((item) => this.canAccess(item.id)).map((item) => ({ ...item, icon: item.id })));
  readonly visibleCommunityMenu = computed(() => this.communityMenu.map((item) => ({ ...item, icon: item.label === 'Messages' ? 'message' : 'calendar' })));
  readonly canManageStudents = computed(() => this.currentUser()?.role === 'admin');
  readonly activeMeta = computed(() => this.schoolMenu.find((item) => item.id === this.activeSection()) ?? (this.activeSection() === 'messages' ? { id: 'messages' as SectionId, icon: 'message', label: 'Messages', description: 'Share school updates with the campus community.', action: 'New message' } : this.activeSection() === 'calendar' ? { id: 'calendar' as SectionId, icon: 'calendar', label: 'Calendar', description: 'Plan school dates, classes, and campus events.', action: 'Add event' } : this.schoolMenu[0]));
  readonly students = signal<StudentRecord[]>([]);
  readonly attendanceDate = signal(this.formatCalendarDate(new Date()));
  readonly attendanceHistory = signal<Record<string, Record<number, StudentRecord['attendance']>>>(this.loadStored('school-attendance-history', {}));
  readonly attendanceDraft = signal<Record<number, StudentRecord['attendance']>>({});
  readonly hasAttendanceChanges = computed(() => Object.keys(this.attendanceDraft()).length > 0);
  readonly attendanceCounts = computed(() => {
    const statuses = this.students().map((student) => this.attendanceStatus(student.id, student.attendance));
    return { present: statuses.filter((status) => status === 'Present').length, late: statuses.filter((status) => status === 'Late').length, absent: statuses.filter((status) => status === 'Absent').length, pending: statuses.filter((status) => status === 'Not marked').length };
  });
  readonly attendanceRate = computed(() => this.students().length ? Math.round((this.attendanceCounts().present + this.attendanceCounts().late) / this.students().length * 1000) / 10 : 0);
  readonly visibleStudents = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.students().filter((student) => !query || `${student.name} ${student.email} ${student.grade} ${student.homeroom}`.toLowerCase().includes(query));
  });
  readonly teachers = signal<PortalRow[]>(this.loadRows('school-demo-teachers', [
    { id: 101, name: 'Maya Patel', email: 'maya.patel@school.demo', primary: 'Mathematics', secondary: 'Middle School', status: 'Active', statusClass: 'active-tag', tone: 'avatar-lilac' },
    { id: 102, name: 'Daniel Lewis', email: 'daniel.lewis@school.demo', primary: 'World History', secondary: 'Humanities', status: 'Active', statusClass: 'active-tag', tone: 'avatar-mint' },
    { id: 103, name: 'Aisha Reed', email: 'aisha.reed@school.demo', primary: 'Science', secondary: 'Laboratory', status: 'On leave', statusClass: 'leave-tag', tone: 'avatar-peach' },
    { id: 104, name: 'Marco Rivera', email: 'marco.rivera@school.demo', primary: 'Creative Arts', secondary: 'Arts', status: 'Active', statusClass: 'active-tag', tone: 'avatar-blue' },
    { id: 105, name: 'Priya Shah', email: 'priya.shah@school.demo', primary: 'English', secondary: 'Humanities', status: 'Active', statusClass: 'active-tag', tone: 'avatar-yellow' },
  ]));
  readonly classes = signal<PortalRow[]>(this.loadRows('school-demo-classes', [
    { id: 201, name: 'Class 8-A', email: '24 enrolled students', primary: 'Grade 8', secondary: 'Maya Patel · Room 204', status: 'Active', statusClass: 'active-tag', tone: 'avatar-blue' },
    { id: 202, name: 'Class 6-B', email: '21 enrolled students', primary: 'Grade 6', secondary: 'Daniel Lewis · Room 112', status: 'Active', statusClass: 'active-tag', tone: 'avatar-mint' },
    { id: 203, name: 'Class 9-C', email: '26 enrolled students', primary: 'Grade 9', secondary: 'Aisha Reed · Lab 3', status: 'Active', statusClass: 'active-tag', tone: 'avatar-lilac' },
    { id: 204, name: 'Class 7-A', email: '23 enrolled students', primary: 'Grade 7', secondary: 'Marco Rivera · Studio 3', status: 'Active', statusClass: 'active-tag', tone: 'avatar-peach' },
  ]));
  readonly fees = signal<PortalRow[]>(this.loadRows('school-demo-fees', [
    { id: 301, name: 'Olivia Chen', email: 'Grade 8 · Tuition', primary: '$420', secondary: 'Due Dec 15', status: 'Due', statusClass: 'due-tag', tone: 'avatar-lilac' },
    { id: 302, name: 'Ethan Williams', email: 'Grade 6 · Tuition', primary: '$420', secondary: 'Paid Dec 02', status: 'Paid', statusClass: 'paid-tag', tone: 'avatar-mint' },
    { id: 303, name: 'Amara Okafor', email: 'Grade 9 · Lab fee', primary: '$85', secondary: 'Due Dec 18', status: 'Due', statusClass: 'due-tag', tone: 'avatar-peach' },
    { id: 304, name: 'Lucas Bennett', email: 'Grade 7 · Tuition', primary: '$420', secondary: 'Paid Dec 04', status: 'Paid', statusClass: 'paid-tag', tone: 'avatar-blue' },
  ]));
  readonly reports: PortalRow[] = [
    { id: 401, name: 'Attendance summary', email: 'Daily campus report', primary: 'Dec 10, 2026', secondary: 'School office', status: 'Ready', statusClass: 'ready-tag', tone: 'avatar-mint' },
    { id: 402, name: 'Enrollment overview', email: 'Term report', primary: 'Fall · Week 14', secondary: 'Admissions', status: 'Ready', statusClass: 'ready-tag', tone: 'avatar-blue' },
    { id: 403, name: 'Grade performance', email: 'Monthly report', primary: 'December 2026', secondary: 'Academic team', status: 'Ready', statusClass: 'ready-tag', tone: 'avatar-lilac' },
  ];
  readonly allSectionRows = computed<PortalRow[]>(() => {
    const section = this.activeSection();
    if (section === 'teachers') return this.teachers();
    if (section === 'classes') return this.classes().map((item) => ({ ...item, secondary: `${this.teacherForClass(item)} · ${this.roomFrom(item.secondary) || 'Room TBD'}` }));
    if (section === 'timetable') return this.lessons().map((lesson, index) => ({ id: 501 + index, name: lesson.subject, email: lesson.teacher, primary: lesson.grade, secondary: `${lesson.room} · ${lesson.time}`, status: 'Scheduled', statusClass: 'scheduled-tag', tone: lesson.tone }));
    if (section === 'fees') return this.fees();
    if (section === 'reports') return this.reports;
    return this.students().map((student) => { const status = section === 'attendance' ? this.attendanceStatus(student.id, student.attendance) : student.attendance; return { id: student.id, name: student.name, email: student.email, primary: student.grade, secondary: student.homeroom, status, statusClass: this.attendanceStatusClass(status), tone: student.tone }; });
  });
  readonly sectionRows = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.allSectionRows().filter((row) => !query || `${row.name} ${row.email} ${row.primary} ${row.secondary} ${row.status}`.toLowerCase().includes(query));
  });
  readonly lessons = signal(this.loadLessonRows());
  readonly subjectOptions = computed(() => this.uniqueOptions([...this.teachers().map((teacher) => teacher.primary), ...this.lessons().map((lesson) => lesson.subject)]));
  readonly departmentOptions = computed(() => this.uniqueOptions(this.teachers().map((teacher) => this.departmentFrom(teacher.secondary))));
  readonly teacherOptions = computed(() => this.teachers().map((teacher) => teacher.name).sort((a, b) => a.localeCompare(b)));
  readonly gradeOptions = computed(() => this.uniqueOptions(['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', ...this.classes().map((item) => item.primary), ...this.students().map((student) => student.grade)], true));
  readonly roomOptions = computed(() => this.uniqueOptions([...this.classes().map((item) => this.roomFrom(item.secondary)), ...this.lessons().map((lesson) => lesson.room), 'Room TBD']));
  readonly homeroomOptions = computed(() => this.uniqueOptions([...this.classes().map((item) => `${item.name.replace(/^Class\s+/i, '')} · ${this.teacherForClass(item)}`), ...this.students().map((student) => student.homeroom)]));
  readonly studentHomeroomOptions = computed(() => {
    const prefix = `${this.draftGrade().replace('Grade ', '')}-`;
    const matches = this.homeroomOptions().filter((room) => room.startsWith(prefix));
    return matches.length ? matches : this.homeroomOptions();
  });
  readonly calendarMonthLabel = computed(() => this.calendarCursor().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
  readonly calendarDays = computed<CalendarDay[]>(() => {
    const cursor = this.calendarCursor();
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const today = this.formatCalendarDate(new Date());
    const events = this.calendarEvents();
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(year, month, index - first.getDay() + 1);
      const key = this.formatCalendarDate(date);
      return { date, key, inMonth: date.getMonth() === month, isToday: key === today, events: events.filter((event) => event.date === key) };
    });
  });
  readonly selectedCalendarEvents = computed(() => this.calendarEvents().filter((event) => event.date === this.selectedCalendarDate()).sort((a, b) => a.startTime.localeCompare(b.startTime)));
  readonly upcomingEvents = computed(() => [...this.calendarEvents()].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3));
  readonly locationOptions = computed(() => this.uniqueOptions([...this.roomOptions(), ...this.calendarEvents().map((event) => event.location)]));
  readonly selectedCalendarLabel = computed(() => {
    const date = new Date(`${this.selectedCalendarDate()}T12:00:00`);
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  });

  sectionHeaders(): [string, string, string, string] {
    const headers: Record<SectionId, [string, string, string, string]> = {
      overview: ['STUDENT', 'GRADE', 'HOMEROOM', 'ATTENDANCE'],
      students: ['STUDENT', 'GRADE', 'HOMEROOM', 'ATTENDANCE'],
      teachers: ['TEACHER', 'SUBJECT', 'DEPARTMENT', 'STATUS'],
      classes: ['CLASS', 'GRADE', 'HOMEROOM TEACHER · ROOM', 'STATUS'],
      attendance: ['STUDENT', 'GRADE', 'HOMEROOM', 'ATTENDANCE'],
      timetable: ['LESSON', 'GRADE', 'ROOM · TIME', 'STATUS'],
      calendar: ['EVENT', 'DATE', 'LOCATION', 'CATEGORY'],
      messages: ['MESSAGE', 'DATE', 'AUTHOR', 'STATUS'],
      fees: ['STUDENT', 'BALANCE', 'DUE DATE', 'STATUS'],
      reports: ['REPORT', 'PERIOD', 'OWNER', 'STATUS'],
      profile: ['DETAIL', 'VALUE', 'CAMPUS', 'ACCESS'],
    };
    return headers[this.activeSection()];
  }

  selectSection(id: SectionId, navItem: string = id): void {
    if (!this.canAccess(id)) {
      this.showToast('This section is not available for your role.');
      return;
    }
    this.activeSection.set(id);
    this.activeNavItem.set(navItem);
    this.sidebarOpen.set(false);
    this.search.set('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openProfile(): void {
    this.activeSection.set('profile');
    this.activeNavItem.set(null);
    this.sidebarOpen.set(false);
    this.search.set('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  saveProfile(user: DemoUser): void {
    const saved = this.auth.updateProfile(user);
    if (saved) this.currentUser.set(saved);
    this.showToast(saved ? 'Profile updated.' : 'Could not update this profile.');
  }

  toggleTheme(): void {
    this.darkTheme.update((isDark) => !isDark);
  }

  canAccess(id: SectionId): boolean {
    const role = this.currentUser()?.role;
    if (id === 'profile') return Boolean(role);
    if (role === 'admin') return true;
    if (role === 'moderator') return ['overview', 'students', 'teachers', 'classes', 'attendance', 'timetable', 'calendar', 'messages'].includes(id);
    return role === 'student' && ['overview', 'attendance', 'timetable', 'calendar', 'messages'].includes(id);
  }

  showSectionAction(): boolean {
    if (this.currentUser()?.role === 'admin') return !['calendar'].includes(this.activeSection());
    return this.currentUser()?.role === 'moderator' && ['attendance', 'messages'].includes(this.activeSection());
  }

  toggleNotifications(): void {
    this.showNotifications.update((open) => !open);
  }

  openNotification(notification: DemoNotification): void {
    this.notifications.update((items) => items.map((item) => item.id === notification.id ? { ...item, read: true } : item));
    this.persistNotifications();
    this.showNotifications.set(false);
    this.selectSection(notification.section);
  }

  markAllNotificationsRead(): void {
    this.notifications.update((items) => items.map((item) => ({ ...item, read: true })));
    this.persistNotifications();
  }

  private loadNotifications(user: DemoUser): DemoNotification[] {
    const storageKey = `student-portal-demo-notifications-${user.id}`;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as DemoNotification[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { /* Use the demo inbox when browser storage is unavailable or invalid. */ }
    const notifications: DemoNotification[] = user.role === 'student' ? [
      { id: 'student-attendance', title: 'Attendance recorded', message: 'Your morning check-in is marked present.', time: 'Today · 9:02 AM', section: 'attendance', read: false },
      { id: 'student-schedule', title: 'Today’s classes', message: 'Mathematics starts at 9:00 AM in Room 204.', time: 'Today · 8:30 AM', section: 'timetable', read: false },
    ] : [
      { id: 'campus-attendance', title: 'Attendance needs review', message: '12 student check-ins are still awaiting follow-up.', time: 'Today · 8:42 AM', section: 'attendance', read: false },
      { id: 'campus-calendar', title: 'Upcoming campus event', message: 'Family conferences are scheduled for this week.', time: 'Today · 8:15 AM', section: 'calendar', read: false },
      { id: 'new-enrollee', title: 'New student records', message: 'Review the latest additions to your student directory.', time: 'Yesterday · 3:20 PM', section: 'students', read: false },
    ];
    try { localStorage.setItem(storageKey, JSON.stringify(notifications)); } catch { /* Keep the inbox usable for this session. */ }
    return notifications;
  }

  private persistNotifications(): void {
    const user = this.currentUser();
    if (!user) return;
    try { localStorage.setItem(`student-portal-demo-notifications-${user.id}`, JSON.stringify(this.notifications())); } catch { /* Notifications remain available until this page closes. */ }
  }

  roleLabel(role: UserRole): string {
    if (role === 'moderator') return 'Teacher';
    return role.charAt(0).toUpperCase() + role.slice(1);
  }

  signIn(): void {
    const user = this.auth.signIn(this.loginEmail(), this.loginPassword());
    if (!user) {
      this.authError.set('That email and password do not match a demo account.');
      return;
    }
    this.currentUser.set(user);
    this.notifications.set(this.loadNotifications(user));
    this.authError.set('');
    this.activeSection.set('overview');
    this.activeNavItem.set('overview');
    if (user.role !== 'student') this.loadStudents();
  }

  quickSignIn(role: UserRole): void {
    const account = {
      admin: ['admin@school.demo', 'admin123'],
      moderator: ['moderator@school.demo', 'mod123'],
      student: ['student@school.demo', 'student123'],
    } satisfies Record<UserRole, [string, string]>;
    this.loginEmail.set(account[role][0]);
    this.loginPassword.set(account[role][1]);
    this.authError.set('');
    this.signIn();
  }

  signOut(): void {
    this.auth.signOut();
    this.currentUser.set(null);
    this.loginEmail.set('');
    this.loginPassword.set('');
    this.students.set([]);
    this.activeSection.set('overview');
    this.activeNavItem.set('overview');
  }

  private loadStudents(): void {
    this.studentApi.getStudents().subscribe({
      next: (students) => this.students.set(students),
      error: () => this.showToast('Could not load student records.'),
    });
  }

  initials(name: string): string {
    return name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  }

  sectionAction(): void {
    const section = this.activeSection();
    if (section === 'attendance') { this.saveAttendance(); return; }
    if (section === 'messages' && this.currentUser()?.role === 'moderator') { this.messageTitle.set(''); this.messageBody.set(''); this.openMessageEditor.set(true); return; }
    if (!this.canManageStudents()) {
      this.showToast('Only administrators can make school-wide changes.');
      return;
    }
    if (section === 'students') {
      this.openAddStudent.set(true);
      return;
    }
    if (section === 'calendar') {
      this.openEventEditor();
      return;
    }
    if (section === 'timetable') { this.addLesson(); return; }
    if (section === 'messages') { this.messageTitle.set(''); this.messageBody.set(''); this.openMessageEditor.set(true); return; }
    if (section === 'fees') { this.showToast('Choose a student row to record a payment.'); return; }
    if (section === 'reports') { this.exportReport(); return; }
    if (section === 'teachers' || section === 'classes') { this.createDirectoryRecord(section); return; }
    this.showToast(`${this.activeMeta().action} workflow opened.`);
  }

  private loadStored<T>(key: string, fallback: T): T {
    try { const saved = localStorage.getItem(key); if (saved) return JSON.parse(saved) as T; } catch { /* Fall back to seeded demo content. */ }
    return fallback;
  }

  private loadRows(key: string, fallback: PortalRow[]): PortalRow[] { return this.loadStored(key, fallback); }

  private saveRows(key: string, rows: PortalRow[]): void {
    try { localStorage.setItem(key, JSON.stringify(rows)); } catch { this.showToast('Saved for this session only.'); }
  }

  private uniqueOptions(values: string[], gradeSort = false): string[] {
    const optionsByKey = new Map<string, string>();
    for (const raw of values) { const value = raw.trim(); if (value && !optionsByKey.has(value.toLocaleLowerCase())) optionsByKey.set(value.toLocaleLowerCase(), value); }
    const options = [...optionsByKey.values()];
    return options.sort((a, b) => gradeSort ? Number(a.match(/\d+/)?.[0] ?? 0) - Number(b.match(/\d+/)?.[0] ?? 0) : a.localeCompare(b));
  }

  private departmentFrom(value: string): string { return value.split(' · ')[0].trim(); }

  private roomFrom(value: string): string {
    return value.split(' · ').map((part) => part.trim()).find((part) => /^(Room|Lab|Studio)\b/i.test(part)) ?? '';
  }

  private teacherForClass(row: PortalRow): string {
    const savedName = row.secondary.split(' · ')[0].trim();
    if (this.teacherOptions()?.includes(savedName)) return savedName;
    const byGrade: Record<string, string> = { 'Grade 6': 'Daniel Lewis', 'Grade 7': 'Marco Rivera', 'Grade 8': 'Maya Patel', 'Grade 9': 'Aisha Reed' };
    return byGrade[row.primary] ?? this.teacherOptions()[0] ?? '';
  }

  private loadLessonRows(): { time: string; subject: string; room: string; grade: string; teacher: string; tone: string }[] {
    const seeds = [
      { time: '09:00', subject: 'Mathematics', room: 'Room 204', grade: 'Grade 8', teacher: 'Maya Patel', tone: 'lesson-lilac' },
      { time: '10:30', subject: 'World History', room: 'Room 112', grade: 'Grade 7', teacher: 'Daniel Lewis', tone: 'lesson-mint' },
      { time: '12:15', subject: 'Creative Arts', room: 'Studio 3', grade: 'Grade 9', teacher: 'Marco Rivera', tone: 'lesson-peach' },
    ];
    const stored = this.loadStored('school-demo-lessons', seeds);
    const oldTeacherNames: Record<string, string> = { AK: 'Maya Patel', JL: 'Daniel Lewis', MR: 'Marco Rivera' };
    return stored.map((lesson) => ({ ...lesson, teacher: oldTeacherNames[lesson.teacher] ?? lesson.teacher }));
  }

  setDraftGrade(grade: string): void {
    this.draftGrade.set(grade);
    const room = this.homeroomOptions().find((item) => item.startsWith(`${grade.replace('Grade ', '')}-`));
    if (room) this.draftRoom.set(room);
  }

  updateAttendance(id: number, attendance: string): void {
    if (!['Present', 'Late', 'Absent', 'Not marked'].includes(attendance) || this.currentUser()?.role === 'student') return;
    this.attendanceDraft.update((draft) => ({ ...draft, [id]: attendance as StudentRecord['attendance'] }));
  }

  attendanceStatus(id: number, currentStatus: StudentRecord['attendance']): StudentRecord['attendance'] {
    const draftStatus = this.attendanceDraft()[id];
    if (draftStatus) return draftStatus;
    const dateStatus = this.attendanceHistory()[this.attendanceDate()]?.[id];
    if (dateStatus) return dateStatus;
    return this.attendanceDate() === this.formatCalendarDate(new Date()) ? currentStatus : 'Not marked';
  }

  private attendanceStatusClass(status: string): string {
    return status === 'Present' ? 'present-tag' : status === 'Late' ? 'late-tag' : status === 'Absent' ? 'absent-tag' : 'pending-tag';
  }

  changeAttendanceDate(date: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    if (this.hasAttendanceChanges()) { this.showToast('Save the current attendance before changing the date.'); return; }
    this.attendanceDate.set(date);
  }

  markAllPresent(): void {
    if (this.currentUser()?.role === 'student') return;
    this.attendanceDraft.set(Object.fromEntries(this.students().map((student) => [student.id, 'Present' as const])));
  }

  private saveAttendance(): void {
    if (this.currentUser()?.role === 'student') return;
    const updates = this.attendanceDraft();
    if (!Object.keys(updates).length) { this.showToast('There are no attendance changes to save.'); return; }
    const savedDay = { ...(this.attendanceHistory()[this.attendanceDate()] ?? {}), ...updates };
    const updatedHistory = { ...this.attendanceHistory(), [this.attendanceDate()]: savedDay };
    this.attendanceHistory.set(updatedHistory);
    try { localStorage.setItem('school-attendance-history', JSON.stringify(updatedHistory)); }
    catch { this.showToast('Attendance saved for this session only.'); }
    if (this.attendanceDate() === this.formatCalendarDate(new Date())) {
      for (const [id, attendance] of Object.entries(updates)) {
        this.studentApi.updateStudent(Number(id), { attendance }).subscribe({ error: () => this.showToast('Attendance saved locally; the API update failed.') });
      }
      this.students.update((items) => items.map((student) => updates[student.id] ? { ...student, attendance: updates[student.id] } : student));
    }
    this.attendanceDraft.set({});
    this.addNotification('Attendance saved', `Attendance for ${new Date(`${this.attendanceDate()}T12:00:00`).toLocaleDateString()} was saved.`, 'attendance');
    this.showToast('Attendance saved successfully.');
  }

  recordPayment(id: number): void {
    if (!this.canManageStudents()) return;
    this.fees.update((rows) => rows.map((row) => row.id === id ? { ...row, secondary: `Paid ${new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}`, status: 'Paid', statusClass: 'paid-tag' } : row));
    this.saveRows('school-demo-fees', this.fees());
    const paid = this.fees().find((row) => row.id === id);
    if (paid) this.addNotification('Payment recorded', `${paid.name}'s fee payment was recorded.`, 'fees');
    this.showToast('Payment recorded and saved.');
  }

  private createDirectoryRecord(section: 'teachers' | 'classes'): void {
    if (!this.canManageStudents()) return;
    this.openRecordEditorFor(section, null);
  }

  private addLesson(): void {
    if (!this.canManageStudents()) return;
    this.openRecordEditorFor('timetable', null);
  }

  private openRecordEditorFor(section: 'teachers' | 'classes' | 'timetable', id: number | null, current?: PortalRow): void {
    this.recordValidationAttempted.set(false);
    this.recordEditorSection.set(section);
    this.recordEditorId.set(id);
    if (section === 'timetable') {
      const lesson = current ? this.lessons()[id! - 501] : this.lessons()[0];
      this.recordName.set(lesson?.subject ?? this.subjectOptions()[0] ?? ''); this.recordPrimary.set(lesson?.grade ?? this.gradeOptions()[0] ?? '');
      this.recordSecondary.set(lesson?.room ?? this.roomOptions()[0] ?? ''); this.recordTertiary.set(lesson?.time ?? '09:00');
      this.recordTeacher.set(this.teacherOptions().includes(lesson?.teacher ?? '') ? lesson!.teacher : this.teacherOptions()[0] ?? '');
    } else if (section === 'teachers') {
      this.recordName.set(current?.name ?? ''); this.recordPrimary.set(current?.primary ?? this.subjectOptions()[0] ?? '');
      this.recordSecondary.set(current ? this.departmentFrom(current.secondary) : this.departmentOptions()[0] ?? ''); this.recordTertiary.set('');
      this.recordTeacher.set('');
    } else {
      const defaultClass = current ?? this.classes().find((item) => this.teacherOptions().includes(this.teacherForClass(item)) && this.teachers().some((teacher) => teacher.name === this.teacherForClass(item) && teacher.status === 'Active')) ?? this.classes()[0];
      this.recordName.set(current?.name ?? ''); this.recordPrimary.set(current?.primary ?? defaultClass?.primary ?? this.gradeOptions()[0] ?? '');
      this.recordSecondary.set(current ? this.teacherForClass(current) : defaultClass ? this.teacherForClass(defaultClass) : this.teacherOptions()[0] ?? '');
      this.recordTertiary.set(current ? this.roomFrom(current.secondary) : defaultClass ? this.roomFrom(defaultClass.secondary) : this.roomOptions()[0] ?? '');
      this.recordTeacher.set('');
    }
    this.openRecordEditor.set(true);
  }

  recordNameLabel(): string { return this.recordEditorSection() === 'timetable' ? 'Lesson subject' : this.recordEditorSection() === 'classes' ? 'Class name' : 'Teacher name'; }
  recordPrimaryLabel(): string { return this.recordEditorSection() === 'teachers' ? 'Subject or role' : 'Grade level'; }
  recordSecondaryLabel(): string { return this.recordEditorSection() === 'teachers' ? 'Department or assignment' : this.recordEditorSection() === 'classes' ? 'Teacher and room' : 'Room'; }

  teacherOptionLabel(name: string): string {
    const teacher = this.teachers().find((item) => item.name === name);
    return teacher && teacher.status !== 'Active' ? `${name} · ${teacher.status}` : name;
  }

  setRecordGrade(grade: string): void {
    this.recordPrimary.set(grade);
    if (this.recordEditorSection() === 'classes') {
      const match = this.classes().find((item) => item.primary === grade);
      if (match) { this.recordSecondary.set(this.teacherForClass(match)); this.recordTertiary.set(this.roomFrom(match.secondary)); }
    } else if (this.recordEditorSection() === 'timetable') {
      const match = this.lessons().find((item) => item.grade === grade);
      if (match) { this.recordName.set(match.subject); this.recordSecondary.set(match.room); this.recordTeacher.set(this.teacherOptions().includes(match.teacher) ? match.teacher : this.teacherOptions()[0] ?? ''); }
    }
  }

  setLessonSubject(subject: string): void {
    this.recordName.set(subject);
    const match = this.lessons().find((lesson) => lesson.subject.toLocaleLowerCase() === subject.toLocaleLowerCase());
    if (match) {
      this.recordPrimary.set(match.grade); this.recordSecondary.set(match.room);
      this.recordTeacher.set(this.teacherOptions().includes(match.teacher) ? match.teacher : this.teacherOptions()[0] ?? '');
    }
  }

  saveDirectoryRecord(): void {
    if (!this.canManageStudents()) return;
    this.recordValidationAttempted.set(true);
    const section = this.recordEditorSection(), id = this.recordEditorId(), name = this.recordName().trim();
    const missingRequiredChoice = section === 'teachers' ? !this.recordSecondary() : section === 'classes' ? !this.recordSecondary() || !this.recordTertiary() : !this.recordSecondary() || !this.recordTeacher() || !this.recordTertiary();
    if (!name || !this.recordPrimary().trim() || missingRequiredChoice) return;
    if (section === 'teachers') {
      const current = this.teachers().find((row) => row.id === id);
      const row: PortalRow = { id: id ?? Date.now(), name, email: current?.email ?? `${name.toLowerCase().replace(/\\s+/g, '.')}@school.demo`, primary: this.recordPrimary().trim(), secondary: this.recordSecondary(), status: current?.status ?? 'Active', statusClass: current?.statusClass ?? 'active-tag', tone: current?.tone ?? 'avatar-mint' };
      const rows = id === null ? [row, ...this.teachers()] : this.teachers().map((item) => item.id === id ? row : item);
      this.teachers.set(rows); this.saveRows('school-demo-teachers', rows);
    } else if (section === 'classes') {
      const current = this.classes().find((row) => row.id === id);
      const row: PortalRow = { id: id ?? Date.now(), name, email: current?.email ?? '0 enrolled students', primary: this.recordPrimary().trim(), secondary: `${this.recordSecondary()} · ${this.recordTertiary()}`, status: current?.status ?? 'Active', statusClass: current?.statusClass ?? 'active-tag', tone: current?.tone ?? 'avatar-blue' };
      const rows = id === null ? [row, ...this.classes()] : this.classes().map((item) => item.id === id ? row : item);
      this.classes.set(rows); this.saveRows('school-demo-classes', rows);
    } else {
      const lesson = { subject: name, grade: this.recordPrimary().trim(), room: this.recordSecondary(), time: this.recordTertiary(), teacher: this.recordTeacher(), tone: 'lesson-blue' };
      const items = this.lessons();
      this.lessons.set((id === null ? [...items, lesson] : items.map((item, index) => 501 + index === id ? lesson : item)).sort((a, b) => a.time.localeCompare(b.time)));
      this.saveLessons();
    }
    this.openRecordEditor.set(false);
    this.recordValidationAttempted.set(false);
    this.showToast(id === null ? `${name} was added.` : `${name} was updated.`);
  }

  editDirectoryRow(id: number): void {
    if (!this.canManageStudents()) return;
    if (this.activeSection() === 'teachers') this.openRecordEditorFor('teachers', id, this.teachers().find((row) => row.id === id));
    else if (this.activeSection() === 'classes') this.openRecordEditorFor('classes', id, this.classes().find((row) => row.id === id));
    else if (this.activeSection() === 'timetable') this.openRecordEditorFor('timetable', id);
  }

  deleteDirectoryRow(id: number): void {
    if (!this.canManageStudents()) return;
    const row = this.sectionRows().find((item) => item.id === id);
    if (row) this.recordToDelete.set({ id, name: row.name });
  }

  confirmDeleteDirectoryRow(): void {
    const id = this.recordToDelete()?.id;
    if (!this.canManageStudents() || id === undefined) return;
    if (this.activeSection() === 'teachers') { const updated = this.teachers().filter((row) => row.id !== id); this.teachers.set(updated); this.saveRows('school-demo-teachers', updated); }
    else if (this.activeSection() === 'classes') { const updated = this.classes().filter((row) => row.id !== id); this.classes.set(updated); this.saveRows('school-demo-classes', updated); }
    else if (this.activeSection() === 'timetable') { this.lessons.update((items) => items.filter((_, index) => 501 + index !== id)); this.saveLessons(); }
    this.recordToDelete.set(null); this.showToast('Record deleted.');
  }

  private saveLessons(): void { try { localStorage.setItem('school-demo-lessons', JSON.stringify(this.lessons())); } catch { this.showToast('Schedule saved for this session only.'); } }

  private addNotification(title: string, message: string, section: SectionId): void {
    this.notifications.update((items) => [{ id: `update-${Date.now()}`, title, message, time: 'Just now', section, read: false }, ...items]);
    this.persistNotifications();
  }

  private exportReport(): void {
    if (this.currentUser()?.role !== 'admin') return;
    const lines = [['Student', 'Email', 'Grade', 'Homeroom', 'Attendance'], ...this.students().map((s) => [s.name, s.email, s.grade, s.homeroom, s.attendance])];
    const csv = lines.map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\\r\\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); link.download = 'school-student-report.csv'; link.click(); URL.revokeObjectURL(link.href);
    this.showToast('Student report downloaded as CSV.');
  }

  publishMessage(): void {
    const title = this.messageTitle().trim(), body = this.messageBody().trim(), author = this.currentUser();
    if (!title || !body || !author || author.role === 'student') { this.showToast('Enter a subject and message first.'); return; }
    const message: SchoolMessage = { id: Date.now(), title, body, author: author.name, date: new Date().toLocaleDateString() };
    this.schoolMessages.update((items) => [message, ...items]);
    try { localStorage.setItem('school-demo-messages', JSON.stringify(this.schoolMessages())); } catch { /* Keep this post for the session. */ }
    const update: DemoNotification = { id: `message-${message.id}`, title: 'New school message', message: title, time: 'Just now', section: 'messages', read: false };
    this.notifications.update((items) => [update, ...items]); this.persistNotifications();
    this.openMessageEditor.set(false); this.showToast('Message published to the campus bulletin.');
  }

  private loadSchoolMessages(): SchoolMessage[] { return this.loadStored('school-demo-messages', [] as SchoolMessage[]); }

  private formatCalendarDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private createDemoCalendarEvents(): CalendarEvent[] {
    try {
      const saved = localStorage.getItem('school-calendar-demo-events');
      if (saved) {
        const parsed = JSON.parse(saved) as CalendarEvent[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { /* Use the demo calendar when browser storage is unavailable. */ }
    const year = new Date().getFullYear();
    const month = new Date().getMonth();
    const date = (day: number) => this.formatCalendarDate(new Date(year, month, day));
    return [
      { id: 701, title: 'Winter concert', date: date(12), startTime: '18:30', endTime: '20:00', location: 'School auditorium', category: 'Campus' },
      { id: 702, title: 'Midterm assessments begin', date: date(15), startTime: '', endTime: '', location: 'All classrooms', category: 'Academic' },
      { id: 703, title: 'Family conferences', date: date(18), startTime: '15:00', endTime: '18:00', location: 'Conference hall', category: 'Meeting' },
    ];
  }

  calendarDayLabel(date: Date): string {
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  selectCalendarDay(date: string): void {
    this.selectedCalendarDate.set(date);
    const selected = new Date(`${date}T12:00:00`);
    this.calendarCursor.set(new Date(selected.getFullYear(), selected.getMonth(), 1));
  }

  moveCalendarMonth(amount: number): void {
    const current = this.calendarCursor();
    const next = new Date(current.getFullYear(), current.getMonth() + amount, 1);
    this.calendarCursor.set(next);
    this.selectedCalendarDate.set(this.formatCalendarDate(next));
  }

  goToCalendarToday(): void {
    const today = new Date();
    this.calendarCursor.set(new Date(today.getFullYear(), today.getMonth(), 1));
    this.selectedCalendarDate.set(this.formatCalendarDate(today));
  }

  openEventEditor(date = this.selectedCalendarDate()): void {
    if (!this.canManageStudents()) {
      this.showToast('Only administrators can edit the school calendar.');
      return;
    }
    this.editingCalendarEventId.set(null);
    this.eventTitle.set('');
    this.eventDate.set(date);
    this.eventStartTime.set('');
    this.eventEndTime.set('');
    this.eventLocation.set('');
    this.eventCategory.set('Campus');
    this.openCalendarEditor.set(true);
  }

  editCalendarEvent(event: CalendarEvent): void {
    if (!this.canManageStudents()) {
      this.showToast('Only administrators can edit the school calendar.');
      return;
    }
    this.editingCalendarEventId.set(event.id);
    this.eventTitle.set(event.title);
    this.eventDate.set(event.date);
    this.eventStartTime.set(event.startTime);
    this.eventEndTime.set(event.endTime);
    this.eventLocation.set(event.location);
    this.eventCategory.set(event.category);
    this.openCalendarEditor.set(true);
  }

  saveCalendarEvent(): void {
    if (!this.canManageStudents()) {
      this.showToast('Only administrators can edit the school calendar.');
      return;
    }
    const title = this.eventTitle().trim();
    const date = this.eventDate();
    if (!title || !date) {
      this.showToast('Enter an event title and date to continue.');
      return;
    }
    const id = this.editingCalendarEventId() ?? Date.now();
    const updated: CalendarEvent = { id, title, date, startTime: this.eventStartTime(), endTime: this.eventEndTime(), location: this.eventLocation().trim(), category: this.eventCategory() };
    this.calendarEvents.update((events) => {
      const existing = this.editingCalendarEventId();
      return existing ? events.map((event) => event.id === existing ? updated : event) : [...events, updated];
    });
    this.persistCalendarEvents();
    this.selectCalendarDay(date);
    this.openCalendarEditor.set(false);
    this.showToast(this.editingCalendarEventId() ? 'Calendar event updated.' : 'Calendar event added.');
    this.editingCalendarEventId.set(null);
  }

  deleteCalendarEvent(): void {
    if (!this.canManageStudents()) {
      this.showToast('Only administrators can edit the school calendar.');
      return;
    }
    const id = this.editingCalendarEventId();
    if (id === null) return;
    this.calendarEvents.update((events) => events.filter((event) => event.id !== id));
    this.persistCalendarEvents();
    this.openCalendarEditor.set(false);
    this.editingCalendarEventId.set(null);
    this.showToast('Calendar event removed.');
  }

  private persistCalendarEvents(): void {
    try {
      localStorage.setItem('school-calendar-demo-events', JSON.stringify(this.calendarEvents()));
    } catch { this.showToast('Event saved for this session only.'); }
  }

  addStudent(): void {
    if (!this.canManageStudents()) {
      this.showToast('Only administrators can add students.');
      return;
    }
    this.studentValidationAttempted.set(true);
    const name = this.draftName().trim();
    const email = this.draftEmail().trim();
    if (!name || !this.isValidEmail(email)) return;
    const student: Omit<StudentRecord, 'id'> = {
      name, email, grade: this.draftGrade(),
      homeroom: this.draftRoom(), attendance: 'Present', tone: 'avatar-mint',
    };
    this.studentApi.createStudent(student).subscribe({
      next: (created) => {
        this.students.update((list) => [created, ...list]);
        this.openAddStudent.set(false);
        this.draftName.set('');
        this.draftEmail.set('');
        this.studentValidationAttempted.set(false);
        this.search.set('');
        this.showToast(`${name} was added to the student directory.`);
      },
      error: () => this.showToast('Could not save this student. Please try again.'),
    });
  }

  isValidEmail(value: string): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()); }

  showToast(message: string): void {
    this.toast.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 2800);
  }
}

