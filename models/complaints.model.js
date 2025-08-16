import { DataTypes } from "sequelize";
import sequelize from "../config/db.js"; 
import User from "./user.model.js";      

const Complaint = sequelize.define("Complaint", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  room: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  photo: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  category: {
    type: DataTypes.ENUM(
      "mess-related",
      "water-supply",
      "bathroom",
      "electricity",
      "internet",
      "floor-related",
      "elevator-related",
      "furniture-related",
      "security-related",
      "other"
    ),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM("pending", "under-progress", "resolved", "rejected"),
    defaultValue: "pending",
  },
}, {
  timestamps: true, 
  tableName: "complaints",
});

Complaint.belongsTo(User, { foreignKey: "userId", as: "user" });
User.hasMany(Complaint, { foreignKey: "userId", as: "complaints" });

export default Complaint;
