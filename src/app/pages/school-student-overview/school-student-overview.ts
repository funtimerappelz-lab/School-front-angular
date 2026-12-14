import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { AppComponent } from '../../app';
import { CountUpDirective } from '../../directives/count-up.directive';
import { SchoolMetricCardComponent } from '../../components/school-metric-card/school-metric-card';
import { LessonRowComponent } from '../../components/lesson-row/lesson-row';

@Component({ selector: 'app-school-student-overview', standalone: true, imports: [CommonModule, CountUpDirective, SchoolMetricCardComponent, LessonRowComponent], templateUrl: './school-student-overview.html', styleUrl: './school-student-overview.css' })
export class SchoolStudentOverviewPageComponent { @Input({ required: true }) ctx!: AppComponent; }
