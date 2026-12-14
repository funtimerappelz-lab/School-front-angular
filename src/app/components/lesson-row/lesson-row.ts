import { Component, Input } from '@angular/core';

@Component({
  selector: 'div[lessonRow]',
  standalone: true,
  templateUrl: './lesson-row.html',
  styleUrl: './lesson-row.css',
})
export class LessonRowComponent {
  @Input({ required: true }) time = '';
  @Input({ required: true }) tone = '';
  @Input({ required: true }) subject = '';
  @Input({ required: true }) room = '';
  @Input({ required: true }) grade = '';
  @Input({ required: true }) teacher = '';
}
