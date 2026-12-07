import mongoose from "mongoose";

const gameResultSchema = new mongoose.Schema(
  {
    resultId: {
      type: Number,
      unique: true,
      index: true,
    },
    userId: {
      type: Number,
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    gameCategoryName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    gameName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    finishTime: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    hintUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

gameResultSchema.pre("save", async function () {
  if (!this.isNew) return;

  const last = await this.constructor
    .findOne({})
    .sort({ resultId: -1 })
    .select("resultId")
    .lean();
  this.resultId = last?.resultId ? last.resultId + 1 : 1;
});

export default mongoose.model("GameResult", gameResultSchema);
