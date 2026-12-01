import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, forwardRef, ViewChild, ElementRef, AfterViewInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Image from '@tiptap/extension-image';
import { common, createLowlight } from 'lowlight';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';

const lowlight = createLowlight(common);

@Component({
  selector: 'app-rich-text-editor',
  standalone: true,
  imports: [CommonModule, NzMessageModule],
  providers: [NzMessageService],
  templateUrl: './rich-text-editor.component.html',
  styleUrls: ['./rich-text-editor.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RichTextEditorComponent),
      multi: true
    }
  ]
})
export class RichTextEditorComponent implements OnInit, OnDestroy, AfterViewInit, ControlValueAccessor {
  @Input() placeholder: string = 'Start typing...';
  @Output() valueChange = new EventEmitter<string>();
  @ViewChild('editorElement', { static: false }) editorElement!: ElementRef;
  @ViewChild('imageFileInput', { static: false }) imageFileInput!: ElementRef<HTMLInputElement>;

  private message = inject(NzMessageService);

  editor!: Editor;
  editorReady = false;
  showFormatDropdown = false;
  showInsertDropdown = false;
  showCodeLanguageDropdown = false;
  showImagePreview = false;
  previewImageSrc = '';

  codeLanguages = [
    { label: 'Plain Text', value: 'text' },
    { label: 'C', value: 'c' },
    { label: 'C-like', value: 'clike' },
    { label: 'C++', value: 'cpp' },
    { label: 'CSS', value: 'css' },
    { label: 'HTML', value: 'html' },
    { label: 'Java', value: 'java' },
    { label: 'JavaScript', value: 'javascript' },
    { label: 'Markdown', value: 'markdown' }
  ];

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private initialContent: string = '';

  constructor(private sanitizer: DomSanitizer) {}

  ngOnInit(): void {
    // Component initialized
  }

  ngAfterViewInit(): void {
    if (this.editorElement) {
      setTimeout(() => {
        // Add click listener for images
        setTimeout(() => {
          this.addImageClickListeners();
        }, 500);
        
        this.editor = new Editor({
          element: this.editorElement.nativeElement,
          extensions: [
            StarterKit.configure({
              codeBlock: false
            }),
            Placeholder.configure({
              placeholder: this.placeholder
            }),
            CodeBlockLowlight.configure({
              lowlight
            }),
            Image.configure({
              inline: true,
              allowBase64: true,
              HTMLAttributes: {
                class: 'editor-image',
              },
            })
          ],
          content: this.initialContent,
          onUpdate: ({ editor }) => {
            const html = editor.getHTML();
            this.onChange(html);
            this.valueChange.emit(html);
          },
          onCreate: ({ editor }) => {
            this.editorReady = true;
            console.log('Editor created with content:', this.initialContent ? this.initialContent.substring(0, 100) + '...' : 'empty');
            // Ensure content is set if we have initial content
            if (this.initialContent) {
              editor.commands.setContent(this.initialContent, { emitUpdate: false });
            }
          }
        });
      }, 0);
    }
  }

  ngOnDestroy(): void {
    if (this.editor) {
      this.editor.destroy();
    }
  }

  writeValue(value: string): void {
    console.log('Rich text editor writeValue called with:', value ? value.substring(0, 100) + '...' : 'empty');
    if (this.editor && value !== this.editor.getHTML()) {
      console.log('Setting content in existing editor');
      this.editor.commands.setContent(value || '', { emitUpdate: false });
    } else if (!this.editor) {
      // Store initial content if editor not yet initialized
      console.log('Editor not ready yet, storing initial content');
      this.initialContent = value || '';
    }
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (this.editor) {
      this.editor.setEditable(!isDisabled);
    }
  }

  toggleBold(): void {
    if (!this.editor) return;
    this.editor.chain().focus().toggleBold().run();
  }

  toggleItalic(): void {
    if (!this.editor) return;
    this.editor.chain().focus().toggleItalic().run();
  }

  toggleUnderline(): void {
    if (!this.editor) return;
    this.editor.chain().focus().toggleStrike().run();
  }

  toggleStrike(): void {
    if (!this.editor) return;
    this.editor.chain().focus().toggleStrike().run();
  }

  toggleOrderedList(): void {
    if (!this.editor) return;
    this.editor.chain().focus().toggleOrderedList().run();
  }

  toggleBulletList(): void {
    if (!this.editor) return;
    this.editor.chain().focus().toggleBulletList().run();
  }

  insertLink(): void {
    if (!this.editor) return;
    const url = window.prompt('Enter URL:');
    if (url) {
      this.editor.chain().focus().setLink({ href: url }).run();
    }
  }

  toggleFormatDropdown(): void {
    this.showFormatDropdown = !this.showFormatDropdown;
    this.showInsertDropdown = false;
    this.showCodeLanguageDropdown = false;
  }

  toggleInsertDropdown(): void {
    this.showInsertDropdown = !this.showInsertDropdown;
    this.showFormatDropdown = false;
    this.showCodeLanguageDropdown = false;
  }

  setFormat(format: string): void {
    if (!this.editor) return;
    
    switch(format) {
      case 'paragraph':
        this.editor.chain().focus().setParagraph().run();
        break;
      case 'heading1':
        this.editor.chain().focus().setHeading({ level: 1 }).run();
        break;
      case 'heading2':
        this.editor.chain().focus().setHeading({ level: 2 }).run();
        break;
      case 'quote':
        this.editor.chain().focus().toggleBlockquote().run();
        break;
    }
    this.showFormatDropdown = false;
  }

  insertImage(): void {
    if (!this.editor) return;
    this.showInsertDropdown = false;
    
    // Trigger file input click
    setTimeout(() => {
      this.imageFileInput?.nativeElement.click();
    }, 0);
  }

  onImageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      
      // Check if it's an image
      if (!file.type.startsWith('image/')) {
        this.message.warning('Please select an image file');
        return;
      }
      
      // Compress and convert image to base64
      this.compressImage(file).then(compressedBase64 => {
        if (this.editor && compressedBase64) {
          this.editor.chain().focus().setImage({ 
            src: compressedBase64,
            alt: file.name,
            title: file.name
          }).run();
        }
      }).catch(error => {
        console.error('Error compressing image:', error);
        this.message.error('Failed to process image. Please try again.');
      });
      
      // Reset input
      input.value = '';
    }
  }

  private compressImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          // Create canvas for resizing
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            reject('Canvas context not available');
            return;
          }
          
          // Set maximum dimensions (max width or height)
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          
          let width = img.width;
          let height = img.height;
          
          // Calculate new dimensions maintaining aspect ratio
          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }
          
          // Set canvas dimensions
          canvas.width = width;
          canvas.height = height;
          
          // Draw resized image
          ctx.drawImage(img, 0, 0, width, height);
          
          // Convert to base64 with compression (quality: 0.7 = 70%)
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          resolve(compressedBase64);
        };
        
        img.onerror = () => {
          reject('Failed to load image');
        };
        
        img.src = e.target?.result as string;
      };
      
      reader.onerror = () => {
        reject('Failed to read file');
      };
      
      reader.readAsDataURL(file);
    });
  }

  insertCodeBlock(): void {
    if (!this.editor) return;
    
    this.editor.chain().focus().setCodeBlock().run();
    this.showInsertDropdown = false;
    this.showCodeLanguageDropdown = true;
  }

  setCodeLanguage(language: string): void {
    if (!this.editor) return;
    
    this.editor.chain().focus().updateAttributes('codeBlock', { language }).run();
    this.showCodeLanguageDropdown = false;
  }

  getActiveFormat(): string {
    if (!this.editor) return 'Normal text';
    
    if (this.editor.isActive('heading', { level: 1 })) return 'Heading 1';
    if (this.editor.isActive('heading', { level: 2 })) return 'Heading 2';
    if (this.editor.isActive('blockquote')) return 'Quote';
    return 'Normal text';
  }

  isActive(feature: string): boolean {
    if (!this.editor) return false;
    
    switch(feature) {
      case 'bold':
        return this.editor.isActive('bold');
      case 'italic':
        return this.editor.isActive('italic');
      case 'strike':
        return this.editor.isActive('strike');
      case 'orderedList':
        return this.editor.isActive('orderedList');
      case 'bulletList':
        return this.editor.isActive('bulletList');
      default:
        return false;
    }
  }

  addImageClickListeners(): void {
    if (!this.editorElement) return;
    
    const images = this.editorElement.nativeElement.querySelectorAll('img');
    images.forEach((img: HTMLImageElement) => {
      img.style.cursor = 'pointer';
      img.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.openImagePreview(img.src);
      });
    });
  }

  openImagePreview(src: string): void {
    this.previewImageSrc = src;
    this.showImagePreview = true;
  }

  closeImagePreview(): void {
    this.showImagePreview = false;
    this.previewImageSrc = '';
  }
}
