import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { AppComponent } from '../../app';
import { CountUpDirective } from '../../directives/count-up.directive';

@Component({ selector: 'app-school-attendance', standalone: true, imports: [CommonModule, CountUpDirective], templateUrl: './school-attendance.html', styleUrl: './school-attendance.css' })
export class SchoolAttendancePageComponent { @Input({ required: true }) ctx!: AppComponent; }
