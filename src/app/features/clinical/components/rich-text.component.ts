import type { ElementRef } from '@angular/core';
import { afterNextRender, ChangeDetectionStrategy, Component, forwardRef, input, viewChild } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-rich-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RichTextComponent), multi: true }],
  template: `
    <span class="clinical-label"
      >{{ label() }}
      @if (required()) {
        <span aria-hidden="true">*</span>
      }
    </span>
    <div class="rte">
      <div class="rte-bar">
        <button type="button" (click)="command('bold')" aria-label="Bold">B</button>
        <button type="button" (click)="command('italic')" aria-label="Italic">I</button>
        <button type="button" (click)="command('underline')" aria-label="Underline">U</button>
        <button type="button" (click)="command('insertUnorderedList')" aria-label="Bullet list">• List</button>
        <button type="button" (click)="command('insertOrderedList')" aria-label="Numbered list">1. List</button>
      </div>
      <div
        #editor
        class="rte-body"
        contenteditable="true"
        role="textbox"
        [attr.aria-label]="label()"
        (input)="emit()"
      ></div>
    </div>
  `,
})
export class RichTextComponent implements ControlValueAccessor {
  readonly label = input('Notes');
  readonly required = input(false);
  private readonly editor = viewChild.required<ElementRef<HTMLDivElement>>('editor');
  private pending = '';
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    afterNextRender(() => {
      this.editor().nativeElement.innerHTML = this.pending;
    });
  }

  writeValue(value: string | null): void {
    this.pending = value ?? '';
    const editor = this.editor();
    if (editor) editor.nativeElement.innerHTML = this.pending;
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    const editor = this.editor();
    if (editor) editor.nativeElement.contentEditable = disabled ? 'false' : 'true';
  }

  command(name: string): void {
    this.editor().nativeElement.focus();
    document.execCommand(name);
    this.emit();
  }

  emit(): void {
    const html = this.editor().nativeElement.innerHTML;
    this.pending = html;
    this.onChange(html);
    this.onTouched();
  }
}
