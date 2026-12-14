import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { AppComponent } from '../../app';
import { CountUpDirective } from '../../directives/count-up.directive';
import { SchoolMetricCardComponent } from '../../components/school-metric-card/school-metric-card';
import { LessonRowComponent } from '../../components/lesson-row/lesson-row';

@Component({ selector: 'app-school-staff-overview', standalone: true, imports: [CommonModule, CountUpDirective, SchoolMetricCardComponent, LessonRowComponent], templateUrl: './school-staff-overview.html', styleUrl: './school-staff-overview.css' })
export class SchoolStaffOverviewPageComponent { @Input({ required: true }) ctx!: AppComponent; }
