import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";
import User from "./user.model.js";  

const Room = sequelize.define("Room", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  number: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
}, {
  timestamps: true,
  tableName: "rooms",
});


Room.hasMany(User, { foreignKey: "roomId", as: "members" });
User.belongsTo(Room, { foreignKey: "roomId", as: "room" });

export default Room;
