import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { AppComponent } from '../../app';

@Component({ selector: 'app-school-calendar', standalone: true, imports: [CommonModule], templateUrl: './school-calendar.html', styleUrl: './school-calendar.css' })
export class SchoolCalendarPageComponent { @Input({ required: true }) ctx!: AppComponent; }
