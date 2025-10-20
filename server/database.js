const mongoose = require('mongoose');

// Personnel Schema
const personnelSchema = new mongoose.Schema({
    armyNumber: { type: String, required: true, unique: true },
    rank: { type: String, required: true },
    firstName: { type: String, required: true },
    middleName: { type: String },
    lastName: { type: String, required: true },
    passport: { type: String },
    enlistmentType: { type: String, required: true },
    courseIntake: { type: String, required: true },
    gender: { type: String, required: true },
    dob: { type: Date, required: true },
    nin: { type: String, required: true },
    genotype: { type: String, required: true },
    bloodGroup: { type: String, required: true },
    enlistmentDate: { type: Date, required: true },
    lastPromotionDate: { type: Date, required: true },
    tosDate: { type: Date, required: true },
    tradeClassification: { type: String, required: true },
    coursesAttended: { type: [String] },
    educationQualification: { type: String, required: true },
    corps: { type: String, required: true },
    currentUnit: { type: String, required: true },
    lastUnits: { type: String },
    howDeployed: { type: String, required: true },
    currentDeployment: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    operationsAttended: { type: String },
    firstNokName: { type: String, required: true },
    firstNokRelationship: { type: String, required: true },
    firstNokPhone: { type: String, required: true },
    secondNokName: { type: String, required: true },
    secondNokRelationship: { type: String, required: true },
    secondNokPhone: { type: String, required: true },
    maritalStatus: { type: String, required: true },
    religion: { type: String, required: true },
    stateOrigin: { type: String, required: true },
    lga: { type: String, required: true },
    deploymentHistory: [{
        unit: String,
        position: String,
        from: Date,
        to: Date
    }],
    leaveHistory: [{
        type: String,
        from: Date,
        to: Date,
        days: Number,
        location: String
    }],
    password: { type: String, required: true }
}, { timestamps: true });

// Command Schema
const commandSchema = new mongoose.Schema({
    armyNumber: { type: String, required: true },
    rank: { type: String, required: true },
    name: { type: String, required: true },
    passport: { type: String },
    appointment: { type: String, required: true },
    appointmentDate: { type: Date, required: true },
    appointmentEndDate: { type: Date },
    biography: { type: String, required: true }
}, { timestamps: true });

// Create models
mongoose.model('Personnel', personnelSchema);
mongoose.model('Command', commandSchema);