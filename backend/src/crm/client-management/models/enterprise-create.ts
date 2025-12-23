import { Enterprise } from "../domain/enterprise.js";

class EnterpriseCreateInDto {
    constructor(
        public name: string,
        public address: string,
        public website: string,
        public logo: string,
        public ownerId?: number | null
    ){}

    static toDto(enterprise: Enterprise | any): EnterpriseCreateInDto {
        return new EnterpriseCreateInDto(
            enterprise.name, 
            enterprise.address, 
            enterprise.website, 
            enterprise.logo,
            enterprise.ownerId);
    }

    public toEntity(): Enterprise {
        return new Enterprise(
            null,
            this.name,
            this.address,
            this.website,
            this.logo,
            this.ownerId
        );
    }
}

class EnterpriseCreateOutDto {
    constructor(
        public id: number | null,
        public name: string,
        public address: string | null,
        public website: string | null,
        public logo: string | null,
        public ownerId: number | null
    ) {}

    public static toDto(enterprise: Enterprise): EnterpriseCreateOutDto {
        return new EnterpriseCreateOutDto(
            enterprise.id,
            enterprise.name,
            enterprise.address || null,
            enterprise.website || null,
            enterprise.logo || null,
            enterprise.ownerId || null
        );
    }
}

export { EnterpriseCreateInDto, EnterpriseCreateOutDto }