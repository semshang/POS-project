const Table = require("../models/tableModel");
const createHttpError = require("http-errors");
const logActivity = require("../utils/activityLogger");

const addTable = async (req, res, next) => {
    try {
        const outletId = req.user.outlet || req.body.outlet;
        
        const existingTable = await Table.findOne({ tableNo: req.body.tableNo, outlet: outletId });
        if (existingTable) {
            return next(createHttpError(400, "Table with this number already exists in this outlet"));
        }

        const newTable = new Table({
            ...req.body,
            outlet: outletId
        });

        await newTable.save();
        await logActivity(req, "TABLE_ADDED", `Table ${newTable.tableNo} added`, "Table");

        res.status(201).json({ success: true, message: "Table added successfully", data: newTable });
    } catch (error) {
        next(error);
    }
};

const getTables = async (req, res, next) => {
    try {
        const outletId = req.user.outlet;
        const tables = await Table.find({ outlet: outletId }).sort({ tableNo: 1 });
        res.status(200).json({ success: true, data: tables });
    } catch (error) {
        next(error);
    }
};

const getTableById = async (req, res, next) => {
    try {
        const table = await Table.findOne({ _id: req.params.id, outlet: req.user.outlet });
        if (!table) {
            return next(createHttpError(404, "Table not found"));
        }
        res.status(200).json({ success: true, data: table });
    } catch (error) {
        next(error);
    }
};

const updateTable = async (req, res, next) => {
    try {
        const table = await Table.findOneAndUpdate(
            { _id: req.params.id, outlet: req.user.outlet },
            req.body,
            { new: true, runValidators: true }
        );

        if (!table) {
            return next(createHttpError(404, "Table not found"));
        }

        await logActivity(req, "TABLE_UPDATED", `Table ${table.tableNo} updated`, "Table");

        res.status(200).json({ success: true, message: "Table updated successfully", data: table });
    } catch (error) {
        if (error.code === 11000) {
            return next(createHttpError(400, "Another table with this number already exists"));
        }
        next(error);
    }
};

const deleteTable = async (req, res, next) => {
    try {
        const table = await Table.findOneAndDelete({ _id: req.params.id, outlet: req.user.outlet });
        if (!table) {
            return next(createHttpError(404, "Table not found"));
        }

        await logActivity(req, "TABLE_DELETED", `Table ${table.tableNo} deleted`, "Table");

        res.status(200).json({ success: true, message: "Table deleted successfully", data: table });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    addTable,
    getTables,
    getTableById,
    updateTable,
    deleteTable
};
