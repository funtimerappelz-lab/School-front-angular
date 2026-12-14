import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { AppComponent } from '../../app';

@Component({ selector: 'app-school-sidebar', standalone: true, imports: [CommonModule], templateUrl: './school-sidebar.html', styleUrl: './school-sidebar.css' })
export class SchoolSidebarComponent { @Input({ required: true }) ctx!: AppComponent; }
