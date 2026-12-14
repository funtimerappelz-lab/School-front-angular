import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { AppComponent } from '../../app';
import { CountUpDirective } from '../../directives/count-up.directive';
import { SchoolAttendancePageComponent } from '../school-attendance/school-attendance';
import { SchoolCalendarPageComponent } from '../school-calendar/school-calendar';
@Component({ selector: 'app-school-records-page', standalone: true, imports: [CommonModule, CountUpDirective, SchoolAttendancePageComponent, SchoolCalendarPageComponent], templateUrl: './school-records-page.html', styleUrl: './school-records-page.css' })
export class SchoolRecordsPageComponent { @Input({ required: true }) ctx!: AppComponent; }
