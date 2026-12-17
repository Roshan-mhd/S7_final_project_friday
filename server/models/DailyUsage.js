import mongoose from "mongoose";

const dailyUsageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    seconds: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true },
);

dailyUsageSchema.index({ userId: 1, date: 1 }, { unique: true });

const DailyUsage = mongoose.model("DailyUsage", dailyUsageSchema);
export default DailyUsage;
