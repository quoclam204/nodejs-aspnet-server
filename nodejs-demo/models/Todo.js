import { DataTypes } from "sequelize";

export function initTodoModel(sequelize) {
  const Todo = sequelize.define("Todo", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    completed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  }, { tableName: "Todos" });

  return Todo;
}
