'use strict';

/** @type {import('sequelize-cli').Migration} */

module.exports = {
  async up(queryInterface) {
    return queryInterface.bulkInsert("AllowedUsers", [
      { email: "melissa.rico@uabc.edu.mx", createdAt: new Date(), updatedAt: new Date() },
      { email: "jl867321@gmail.com", createdAt: new Date(), updatedAt: new Date() },
      { email: "mraymaro13@gmail.com", createdAt: new Date(), updatedAt: new Date() },
    ]);
  },

  async down(queryInterface) {
    return queryInterface.bulkDelete("AllowedUsers", null, {});
  },
};
