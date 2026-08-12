const Customer = require("../models/customerModel");
const createHttpError = require("http-errors");
const logActivity = require("../utils/activityLogger");

const addCustomer = async (req, res, next) => {
    try {
        const outletId = req.user.outlet || req.body.outlet;
        
        const existingCustomer = await Customer.findOne({ phone: req.body.phone, outlet: outletId });
        if (existingCustomer) {
            return next(createHttpError(400, "Customer with this phone number already exists in this outlet"));
        }

        const newCustomer = new Customer({
            ...req.body,
            outlet: outletId
        });

        await newCustomer.save();
        await logActivity(req, "CUSTOMER_ADDED", `Customer ${newCustomer.name} added`, "Customer");

        res.status(201).json({ success: true, message: "Customer added successfully", data: newCustomer });
    } catch (error) {
        next(error);
    }
};

const getCustomers = async (req, res, next) => {
    try {
        const outletId = req.user.outlet;
        const customers = await Customer.find({ outlet: outletId }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: customers });
    } catch (error) {
        next(error);
    }
};

const getCustomerById = async (req, res, next) => {
    try {
        const customer = await Customer.findOne({ _id: req.params.id, outlet: req.user.outlet });
        if (!customer) {
            return next(createHttpError(404, "Customer not found"));
        }
        res.status(200).json({ success: true, data: customer });
    } catch (error) {
        next(error);
    }
};

const updateCustomer = async (req, res, next) => {
    try {
        const customer = await Customer.findOneAndUpdate(
            { _id: req.params.id, outlet: req.user.outlet },
            req.body,
            { new: true, runValidators: true }
        );

        if (!customer) {
            return next(createHttpError(404, "Customer not found"));
        }

        await logActivity(req, "CUSTOMER_UPDATED", `Customer ${customer.name} updated`, "Customer");

        res.status(200).json({ success: true, message: "Customer updated successfully", data: customer });
    } catch (error) {
        if (error.code === 11000) {
            return next(createHttpError(400, "Another customer with this phone number already exists"));
        }
        next(error);
    }
};

const deleteCustomer = async (req, res, next) => {
    try {
        const customer = await Customer.findOneAndDelete({ _id: req.params.id, outlet: req.user.outlet });
        if (!customer) {
            return next(createHttpError(404, "Customer not found"));
        }

        await logActivity(req, "CUSTOMER_DELETED", `Customer ${customer.name} deleted`, "Customer");

        res.status(200).json({ success: true, message: "Customer deleted successfully", data: customer });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    addCustomer,
    getCustomers,
    getCustomerById,
    updateCustomer,
    deleteCustomer
};
