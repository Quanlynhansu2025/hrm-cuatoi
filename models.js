const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'database.sqlite'),
  logging: false
});

const User = sequelize.define('User', {
  email: { type: DataTypes.STRING, unique: true, allowNull: false },
  password_hash: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.STRING, defaultValue: 'employee' }
}, { tableName: 'users', timestamps: true });

const Employee = sequelize.define('Employee', {
  employee_code: { type: DataTypes.STRING, unique: true },
  first_name: DataTypes.STRING,
  last_name: DataTypes.STRING,
  email: DataTypes.STRING,
  phone: DataTypes.STRING,
  position: DataTypes.STRING,
  hire_date: DataTypes.DATE,
  status: { type: DataTypes.STRING, defaultValue: 'active' }
}, { tableName: 'employees', timestamps: true });

User.hasOne(Employee, { foreignKey: 'user_id' });
Employee.belongsTo(User, { foreignKey: 'user_id' });

module.exports = { sequelize, User, Employee };
