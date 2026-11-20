import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: Number,
      unique: true,
      index: true, // Fast lookup and ensure uniqueness
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false, // Don't include password in queries by default
    },
    // Google identity is stored only after a Google ID token has been verified
    // by the backend. `googleId` is the token's immutable Google subject (`sub`).
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
      trim: true,
    },
    authProvider: {
      type: String,
      enum: ["password", "google", "facebook"],
      default: "password",
    },
    googleProfile: {
      name: { type: String, default: null, trim: true },
      picture: { type: String, default: null, trim: true },
      email: { type: String, default: null, lowercase: true, trim: true },
    },
    // Facebook identity is stored only after Facebook validates its access token.
    facebookId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
      trim: true,
    },
    facebookProfile: {
      name: { type: String, default: null, trim: true },
      picture: { type: String, default: null, trim: true },
      email: { type: String, default: null, lowercase: true, trim: true },
    },
    flag: {
      type: Number,
      required: true,
      // SuperAdmin - 0, OrganizationAdmin - 1, Parent - 2,
      // Therapist - 3, ParentsGlobal - 4, TherapistsGlobal - 5,
      // ZonalAdmin - 6, Admin - 7
      enum: [0, 1, 2, 3, 4, 5, 6, 7],
    },
    status: {
      type: Number,
      default: 1, // 1 = Active, 0 = Inactive
      enum: [0, 1],
    },
    profileImg: {
      type: String,
      default: null,
      trim: true,
    },
    city: {
      type: String,
      default: null,
      trim: true,
    },
    state: {
      type: String,
      default: null,
      trim: true,
    },
    pincode: {
      type: String,
      default: null,
      trim: true,
    },
    address: {
      type: String,
      default: null,
      trim: true,
    },
    phone: {
      type: String,
      default: null,
      trim: true,
    },
    country: {
      type: String,
      default: null,
      trim: true,
    },
    resetPasswordOTP: {
      type: String,
      default: null,
    },
    resetPasswordOTPExpiry: {
      type: Date,
      default: null,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    referralCode: {
      type: String,
      unique: true,
      index: true,
    },

    org_name: {
      type: String,
      unique: false,
      index: true,
    },
    globalStatus: {
      type: Boolean,
      default: false,
    },


  },
  { timestamps: true }
);

// Auto-increment userId for each new user
userSchema.pre("save", async function () {
  if (!this.isNew) {
    return;
  }

  const session = this.$session?.() || undefined;

  // Find the user with the highest userId and increment it
  const lastUser = await this.constructor
    .findOne({})
    .sort({ userId: -1 })
    .select("userId")
    .session(session)
    .lean();

  this.userId = lastUser && lastUser.userId ? lastUser.userId + 1 : 1;
});

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 10);
});

// Method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model("User", userSchema);
