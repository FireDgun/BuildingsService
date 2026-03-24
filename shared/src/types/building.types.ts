export interface IBuildingAddress {
  street: string;
  city: string;
  zipCode?: string;
}

export interface IBuilding {
  _id: string;
  name: string;
  address: IBuildingAddress;
  floors: number;
  totalApartments: number;
  committeeMembers?: string[];
  monthlyFee: number;
  commonAreas?: string[];
  managedSince?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
