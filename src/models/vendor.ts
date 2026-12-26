import mongoose, { type Model, Schema } from "mongoose";

export interface VendorStockEntry {
  itemId: string;
  price: number;
  stock: number;
}

export interface IVendor {
  key: string;
  stock: VendorStockEntry[];
  lastRotated: number;
}

const vendorStockSchema = new Schema<VendorStockEntry>(
  {
    itemId: { type: String, required: true },
    price: { type: Number, required: true, min: 1 },
    stock: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const vendorSchema = new Schema<IVendor>({
  key: { type: String, required: true, unique: true, default: "global" },
  stock: { type: [vendorStockSchema], default: [] },
  lastRotated: { type: Number, default: 0 },
});

const Vendor: Model<IVendor> =
  (mongoose.models.Vendor as Model<IVendor>) ||
  mongoose.model<IVendor>("Vendor", vendorSchema);

export default Vendor;
