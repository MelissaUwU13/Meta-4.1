'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  const AllowedUsers = sequelize.define("AllowedUsers", {
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    }
  });

  return AllowedUsers;
};