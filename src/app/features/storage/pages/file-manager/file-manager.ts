import { ChangeDetectionStrategy, Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import {
  LucideCheck,
  LucideCircleAlert,
  LucideCircleCheck,
  LucideCopy,
  LucideDynamicIcon,
  LucideFileText,
  LucideImage,
  LucideLink,
  LucideMusic,
  LucideTrash2,
  LucideUpload,
  type LucideIconInput,
} from '@lucide/angular';
import { UiDialogService, UiModalComponent } from '../../../../shared/ui/dialog/dialog';
import { UiLoaderComponent } from '../../../../shared/ui/loader/ui-loader';
import { UiPageHeaderComponent } from '../../../../shared/ui/page-header/ui-page-header';
import { StorageService, UploadProgress } from '../../services/storage';
import {
  StorageBucket,
  UploadResponse,
  SignedUrlResponse,
} from '../../../../core/models/storage.model';

interface FileEntry {
  path: string;
  size: number;
  mimeType: string;
  bucket: StorageBucket;
}

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

@Component({
  selector: 'app-file-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    LucideCheck,
    LucideCircleAlert,
    LucideCircleCheck,
    LucideCopy,
    LucideDynamicIcon,
    LucideLink,
    LucideTrash2,
    LucideUpload,
    UiLoaderComponent,
    UiModalComponent,
    UiPageHeaderComponent,
  ],
  template: `
    <div class="page-root mx-auto max-w-4xl space-y-6 p-6">
      <ui-page-header
        title="Gerenciador de arquivos"
        description="Upload e gestão de arquivos na plataforma"
      />

      <div class="segmented" role="group" aria-label="Destino do upload">
        @for (b of buckets; track b.value) {
          <button
            type="button"
            class="segmented-item"
            [attr.aria-pressed]="selectedBucket() === b.value"
            (click)="selectedBucket.set(b.value)"
          >
            <svg [lucideIcon]="b.icon" class="size-4" aria-hidden="true"></svg>
            {{ b.label }}
          </button>
        }
      </div>

      <section
        class="dropzone space-y-4 rounded-xl border-2 border-dashed bg-surface p-8 text-center"
        [class.is-over]="isDragOver()"
        aria-label="Área de upload"
        (dragover)="onDragOver($event)"
        (dragleave)="isDragOver.set(false)"
        (drop)="onDrop($event)"
      >
        @if (!uploading()) {
          <span
            class="mx-auto grid size-12 place-items-center rounded-full bg-surface-subtle text-muted"
            aria-hidden="true"
          >
            <svg lucideUpload class="size-5"></svg>
          </span>
          <div>
            <p class="text-sm text-muted">
              Arraste um arquivo aqui ou
              <label class="text-link cursor-pointer has-[:focus-visible]:outline-2">
                selecione do computador
                <input type="file" class="sr-only" (change)="onFileSelected($event)" />
              </label>
            </p>
            <p class="mt-1 text-xs text-muted">Tamanho máximo: 50 MB</p>
          </div>
        } @else {
          <div class="mx-auto max-w-xs space-y-2" aria-live="polite">
            <p class="text-sm font-medium text-foreground tabular-nums">
              Enviando… {{ uploadProgress() }}%
            </p>
            <div
              class="h-2 overflow-hidden rounded-full bg-surface-subtle"
              role="progressbar"
              aria-label="Progresso do upload"
              [attr.aria-valuenow]="uploadProgress()"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                class="h-full origin-left rounded-full bg-brand transition-transform duration-300 ease-out"
                [style.transform]="'scaleX(' + uploadProgress() / 100 + ')'"
              ></div>
            </div>
          </div>
        }

        @if (uploadError()) {
          <p class="alert alert-danger text-left" role="alert">
            <svg
              lucideCircleAlert
              class="mt-0.5 size-4 shrink-0 text-danger"
              aria-hidden="true"
            ></svg>
            <span>{{ uploadError() }}</span>
          </p>
        }
        @if (uploadedFile()) {
          <div class="alert alert-success text-left" role="status">
            <svg
              lucideCircleCheck
              class="mt-0.5 size-4 shrink-0 text-success"
              aria-hidden="true"
            ></svg>
            <div class="min-w-0">
              <p class="font-medium">Upload concluído</p>
              <p class="mt-0.5 truncate font-mono text-xs text-muted">{{ uploadedFile()!.path }}</p>
            </div>
          </div>
        }
      </section>

      @if (recentFiles().length > 0) {
        <section class="overflow-hidden rounded-xl border border-border bg-surface">
          <h2 class="border-b border-border px-5 py-4 text-base font-semibold">
            Arquivos recentes
          </h2>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-surface-subtle">
                <tr>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Caminho</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Tipo</th>
                  <th scope="col" class="eyebrow px-4 py-3 text-left">Tamanho</th>
                  <th scope="col" class="px-4 py-3"><span class="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @for (file of recentFiles(); track file.path) {
                  <tr class="hover:bg-surface-subtle">
                    <td class="table-cell max-w-xs truncate font-mono text-xs text-muted">
                      {{ file.path }}
                    </td>
                    <td class="table-cell text-xs text-muted">{{ file.mimeType }}</td>
                    <td class="table-cell text-xs text-muted">{{ formatSize(file.size) }}</td>
                    <td class="table-cell">
                      <div class="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          class="btn-ghost min-h-9"
                          [disabled]="generatingLink() === file.path"
                          [attr.aria-busy]="generatingLink() === file.path || null"
                          (click)="generateLink(file)"
                        >
                          @if (generatingLink() === file.path) {
                            <ui-loader size="sm" />
                          } @else {
                            <svg lucideLink class="size-4" aria-hidden="true"></svg>
                          }
                          Gerar link
                        </button>
                        <button
                          type="button"
                          class="btn-icon size-9 hover:text-danger"
                          [disabled]="deletingPath() === file.path"
                          [attr.aria-label]="'Excluir ' + file.path"
                          (click)="deleteFile(file)"
                        >
                          @if (deletingPath() === file.path) {
                            <ui-loader size="sm" />
                          } @else {
                            <svg lucideTrash2 class="size-4" aria-hidden="true"></svg>
                          }
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <ui-modal
        [open]="linkOpen()"
        title="Link temporário gerado"
        [description]="
          signedUrl() ? 'Expira em ' + (signedUrl()!.expiresAt | date: 'dd/MM/yyyy HH:mm') : ''
        "
        (closed)="linkOpen.set(false)"
      >
        @if (signedUrl(); as link) {
          <p class="rounded-md bg-surface-subtle p-3 font-mono text-xs break-all text-foreground">
            {{ link.signedUrl }}
          </p>
        }
        <footer uiModalFooter class="ui-dialog__footer">
          <button type="button" class="btn-ghost" (click)="linkOpen.set(false)">Fechar</button>
          <button type="button" class="btn-primary" (click)="copyLink()">
            @if (linkCopied()) {
              <svg lucideCheck class="size-4" aria-hidden="true"></svg>
              Copiado
            } @else {
              <svg lucideCopy class="size-4" aria-hidden="true"></svg>
              Copiar link
            }
          </button>
        </footer>
      </ui-modal>
    </div>
  `,
})
export class FileManagerPage {
  private readonly storageService = inject(StorageService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly dialog = inject(UiDialogService);

  readonly selectedBucket = signal<StorageBucket>('images');
  readonly uploading = signal(false);
  readonly uploadProgress = signal(0);
  readonly uploadError = signal<string | undefined>(undefined);
  readonly uploadedFile = signal<UploadResponse | null>(null);
  readonly isDragOver = signal(false);
  readonly recentFiles = signal<FileEntry[]>([]);
  readonly generatingLink = signal<string | null>(null);
  readonly signedUrl = signal<SignedUrlResponse | null>(null);
  readonly linkOpen = signal(false);
  readonly linkCopied = signal(false);
  readonly deletingPath = signal<string | null>(null);

  readonly buckets: { value: StorageBucket; label: string; icon: LucideIconInput }[] = [
    { value: 'images', label: 'Imagens', icon: LucideImage },
    { value: 'audios', label: 'Áudios', icon: LucideMusic },
    { value: 'documents', label: 'Documentos', icon: LucideFileText },
  ];

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.processFile(file);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.processFile(file);
    input.value = '';
  }

  private processFile(file: File): void {
    if (file.size > MAX_FILE_SIZE) {
      this.uploadError.set(
        `Arquivo muito grande. Tamanho máximo: 50MB (${this.formatSize(file.size)} selecionado)`,
      );
      return;
    }

    this.uploadError.set(undefined);
    this.uploadedFile.set(null);
    this.uploading.set(true);
    this.uploadProgress.set(0);

    this.storageService.uploadFile(file, this.selectedBucket()).subscribe({
      next: (progress: UploadProgress) => {
        this.uploadProgress.set(progress.progress);
        if (progress.complete && progress.response) {
          this.uploading.set(false);
          this.uploadedFile.set(progress.response);
          this.recentFiles.update((files) => [
            {
              path: progress.response!.path,
              size: progress.response!.size,
              mimeType: progress.response!.mimetype,
              bucket: progress.response!.bucket,
            },
            ...files,
          ]);
        }
      },
      error: (err: Error) => {
        this.uploading.set(false);
        this.uploadError.set(err.message);
      },
    });
  }

  generateLink(file: FileEntry): void {
    this.generatingLink.set(file.path);
    this.storageService.getSignedUrl(file.bucket, file.path).subscribe({
      next: (res) => {
        this.generatingLink.set(null);
        this.linkCopied.set(false);
        this.signedUrl.set(res);
        this.linkOpen.set(true);
      },
      error: (err: Error) => {
        this.generatingLink.set(null);
        this.uploadError.set(err.message);
      },
    });
  }

  copyLink(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const url = this.signedUrl()?.signedUrl;
    if (url) {
      navigator.clipboard.writeText(url).then(() => {
        this.linkCopied.set(true);
        setTimeout(() => this.linkCopied.set(false), 2000);
      });
    }
  }

  deleteFile(file: FileEntry): void {
    this.dialog
      .confirm({
        title: 'Excluir arquivo?',
        description: `${file.path} será removido do armazenamento. Esta ação não pode ser desfeita.`,
        confirmLabel: 'Excluir',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (confirmed) this.doDelete(file);
      });
  }

  private doDelete(file: FileEntry): void {
    this.deletingPath.set(file.path);
    this.uploadError.set(undefined);
    this.storageService.deleteFile({ bucket: file.bucket, path: file.path }).subscribe({
      next: () => {
        this.deletingPath.set(null);
        this.recentFiles.update((files) => files.filter((f) => f.path !== file.path));
      },
      error: (err: Error) => {
        this.deletingPath.set(null);
        this.uploadError.set(err.message);
      },
    });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
