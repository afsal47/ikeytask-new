// Fields are undecorated (no class-validator/Swagger) and could not be verified against Server —
// TS erases undecorated properties from compiled output, so presence/shape here is unconfirmed.
// Carried over from Old as-is.
export class UploadAttachmentDto {
  taskId: number;
  file: Express.Multer.File;
}

export class AttachmentResponseDto {
  id: number;
  fileName: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: number;
  uploadedDate: Date;
  uploaderName?: string;
}
