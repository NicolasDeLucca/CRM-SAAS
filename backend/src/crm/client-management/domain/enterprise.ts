export class Enterprise {
    constructor(
        public id: number | null,
        public name: string,
        public address: string,
        public website: string,
        public logo: string,
        public ownerId?: number | null
    ) {}
}