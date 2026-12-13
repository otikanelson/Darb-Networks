// models/user.model.js - Updated to match new database schema
module.exports = (sequelize, Sequelize) => {
  const User = sequelize.define("users", {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    email: {
      type: Sequelize.STRING(100),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    password: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    firebase_uid: {
      type: Sequelize.STRING(128),
      allowNull: true,
      unique: true
    },
    fullName: {
      type: Sequelize.STRING(100),
      allowNull: false
    },
    userType: {
      type: Sequelize.ENUM('founder', 'investor', 'admin'),
      allowNull: false
    },
    companyName: {
      type: Sequelize.STRING(100),
      allowNull: true
    },
    phoneNumber: {
      type: Sequelize.STRING(20),
      allowNull: true
    },
    address: {
      type: Sequelize.TEXT,
      allowNull: true
    },
    bvn: {
      type: Sequelize.STRING(11),
      allowNull: true
    },
    cacNumber: {
      type: Sequelize.STRING(50),
      allowNull: true
    },
    accountNumber: {
      type: Sequelize.STRING(10),
      allowNull: true
    },
    bankName: {
      type: Sequelize.STRING(50),
      allowNull: true
    },
    profileImageUrl: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    isActive: {
      type: Sequelize.BOOLEAN,
      defaultValue: true
    },
    isVerified: {
      type: Sequelize.BOOLEAN,
      defaultValue: false
    },
    // Was missing from the model even though the column exists and the code uses it everywhere.
    // Without it, Sequelize silently ignored every "mark email verified" update, so the column
    // stayed false and investing failed with "Please verify your email" for verified users.
    isEmailVerified: {
      type: Sequelize.BOOLEAN,
      defaultValue: false
    },
    emailVerifiedAt: {
      type: Sequelize.DATE,
      allowNull: true
    },
    lastLoginAt: {
      type: Sequelize.DATE,
      allowNull: true
    },
    investorType: {
      type: Sequelize.ENUM('individual', 'angel', 'organization'),
      allowNull: true
    },
    organizationName: {
      type: Sequelize.STRING(150),
      allowNull: true
    },
    linkedinUrl: {
      type: Sequelize.STRING(255),
      allowNull: true
    },
    createdAt: {
      type: Sequelize.DATE,
      defaultValue: Sequelize.NOW,
      field: 'createdAt'
    },
    updatedAt: {
      type: Sequelize.DATE,
      defaultValue: Sequelize.NOW,
      field: 'updatedAt'
    }
  }, {
    // Table options
    tableName: 'users',
    timestamps: true,
    underscored: false, // Use camelCase
    indexes: [
      {
        unique: true,
        fields: ['email']
      },
      {
        unique: true,
        fields: ['firebase_uid']
      },
      {
        fields: ['userType']
      },
      {
        fields: ['isActive']
      }
    ]
  });

  return User;
};