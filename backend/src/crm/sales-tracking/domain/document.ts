export class Document {
    constructor(
        public id: number | null,
        public s3Key: string,
        public s3Bucket: string,
        public originalName: string,
        public fileSize: number,
        public mimeType: string,
        public leadId: number
    ){ }
}