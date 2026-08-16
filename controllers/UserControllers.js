const HttpError = require("../models/errorModel");
const UserModel = require("../models/userModel");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const uuid = require("uuid").v4;
const fs = require("fs");
const path = require("path");
const cloudinary = require("../utils/cloudinary");

const registerUser = async (req, res, next) => {
  try {
    const { fullName, email, password, confirmPassword } = req.body;
    if (!fullName || !email || !password || !confirmPassword) {
      return next(new HttpError("fill in all fields", 422));
    }
    const lowerCasedEmail = email.toLowerCase();
    const emailExists = await UserModel.findOne({ email: lowerCasedEmail });
    if (emailExists) {
      return next(new HttpError("email already exists", 422));
    }
    if (password !== confirmPassword) {
      return next(new HttpError("passwords do not match", 422));
    }
    if (password.length < 6) {
      return next(new HttpError("password must be at least 6 characters", 422));
    }
    const salt = await bcrypt.genSalt(10);
    hashedPassword = await bcrypt.hash(password, salt);
    const newUser = await UserModel.create({
      fullName,
      email,
      password: hashedPassword,
    });
    res.json(newUser).status(201);
  } catch (error) {
    return next(new HttpError(error));
  }
};

const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new HttpError("fill in all fields", 422));
    }
    const lowerCasedEmail = email.toLowerCase();

    const user = await UserModel.findOne({ email: lowerCasedEmail });

    if (!user) {
      return next(new HttpError("Invalid Credentials", 404));
    }
    // const { uPassword, ...userInfo } = user;
    const comparePass = await bcrypt.compare(password, user?.password);
    if (!comparePass) {
      return next(new HttpError("Invalid Credentials", 404));
    }
    const token = jwt.sign({ id: user?._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });
    res.json({ token, id: user?._id }).status(200);
  } catch (error) {
    return next(new HttpError(error));
  }
};

const getUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await UserModel.findById(id);
    if (!user) {
      return next(new HttpError("User not found", 404));
    }
    res.json(user).status(200);
  } catch (error) {
    return next(new HttpError(error));
  }
};

const getUsers = async (req, res, next) => {
  try {
    const users = await UserModel.find().limit(10).sort({ createdAt: -1 });
    res.json(users).status(200);
  } catch (error) {
    return next(new HttpError(error));
  }
};

const editUser = async (req, res, next) => {
  try {
    const { fullName, bio } = req.body;
    const editUser = await UserModel.findByIdAndUpdate(
      req.user.id,
      {
        fullName,
        bio,
      },
      { new: true },
    );
    res.json(editUser).status(200);
  } catch (error) {
    return next(new HttpError(error));
  }
};

const followUnfollowUser = async (req, res, next) => {
  try {
    const userToFollowId = req.params.id;
    if (req.params.id === req.user.id) {
      return next(new HttpError("You can't follow/unfollow yourself", 422));
    }
    const currentUser = await UserModel.findById(req.user.id);
    const isFollowing = currentUser?.following?.includes(userToFollowId);
    if (!isFollowing) {
      const updatedUser = await UserModel.findByIdAndUpdate(
        userToFollowId,
        { $addToSet: { followers: req.user.id } },
        { new: true },
      );
      await UserModel.findByIdAndUpdate(
        req.user.id,
        { $addToSet: { following: userToFollowId } },
        { new: true },
      );
      res.json(updatedUser).status(200);
    } else {
      const updatedUser = await UserModel.findByIdAndUpdate(
        userToFollowId,
        { $pull: { followers: req.user.id } },
        { new: true },
      );
      await UserModel.findByIdAndUpdate(
        req.user.id,
        { $pull: { following: userToFollowId } },
        { new: true },
      );
      res.status(200).json(updatedUser);
    }
  } catch (error) {
    return next(new HttpError(error));
  }
};

const changeUserAvatar = async (req, res, next) => {
  try {
    if (!req.files?.avatar) {
      return next(new HttpError("no avatar provided", 422));
    }

    const { avatar } = req.files;

    if (avatar.size > 5000000) {
      return next(new HttpError("avatar size should be less than 5mb", 422));
    }

    const fileName = avatar.name;
    const splittedFilename = fileName.split(".");

    const newFilename =
      splittedFilename[0] +
      uuid() +
      "." +
      splittedFilename[splittedFilename.length - 1];

    const uploadPath = path.join(__dirname, "..", "uploads", newFilename);

    // move file first
    await avatar.mv(uploadPath);

    // upload to cloudinary
    const result = await cloudinary.uploader.upload(uploadPath, {
      resource_type: "image",
    });

    // IMPORTANT: use !
    if (!result.secure_url) {
      return next(new HttpError("couldn't upload image to cloudinary", 422));
    }

    const updatedUser = await UserModel.findByIdAndUpdate(
      req.user.id,
      {
        profilePhoto: result.secure_url,
      },
      {
        new: true,
      },
    );

    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error("CHANGE AVATAR ERROR:", error);

    return next(
      new HttpError(error?.message || "Could not change avatar", 500),
    );
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUser,
  getUsers,
  editUser,
  followUnfollowUser,
  changeUserAvatar,
};
