import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { validateFile } from '@shared/validators/talent-validators';

/** File picker with drag & drop, client-side type/size checks and an optional progress bar. */
@Component({
  selector: 'app-file-upload',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './file-upload.component.html',
  styleUrl: './file-upload.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileUploadComponent {
  readonly accept = input.required<string[]>();
  readonly maxBytes = input.required<number>();
  readonly label = input('file');
  readonly buttonText = input('Choose file');
  /** 0–100 while uploading, null otherwise */
  readonly progress = input<number | null>(null);
  readonly disabled = input(false);

  readonly fileSelected = output<File>();

  protected readonly error = signal<string | null>(null);
  protected readonly dragging = signal(false);

  onInput(event: Event) {
    const el = event.target as HTMLInputElement;
    const file = el.files?.[0];
    el.value = ''; // allow choosing the same file again
    if (file) this.handle(file);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file && !this.disabled()) this.handle(file);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.dragging.set(true);
  }

  private handle(file: File) {
    const err = validateFile(file, { types: this.accept(), maxBytes: this.maxBytes(), label: this.label() });
    this.error.set(err);
    if (!err) this.fileSelected.emit(file);
  }
}
