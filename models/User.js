import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: { type: String, trim: true },
    photoUrl: { type: String, trim: true },
    token: { type: mongoose.Schema.Types.Mixed, select: false },
  },
  { collection: "users" },
);

export default mongoose.models.User || mongoose.model("User", userSchema);
