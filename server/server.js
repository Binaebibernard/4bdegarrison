require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const ExcelJS = require('exceljs');
const { PDFDocument, rgb } = require('pdf-lib');
const fs = require('fs');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/4brigade', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', () => {
    console.log('Connected to MongoDB');
});

// Models
require('./models/Personnel');
require('./models/Command');

const Personnel = mongoose.model('Personnel');
const Command = mongoose.model('Command');

// File upload configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage });

// Authentication middleware
const authenticateAdmin = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.username !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

const authenticatePersonnel = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.personnelId = decoded.id;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

// Routes

// Admin login
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    
    if (username === 'admin' && password === '4Ekehuan') {
        const token = jwt.sign({ username }, process.env.JWT_SECRET, { expiresIn: '8h' });
        res.json({ success: true, token });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

// Personnel login
app.post('/api/personnel/login', async (req, res) => {
    const { armyNumber, password } = req.body;
    
    try {
        const personnel = await Personnel.findOne({ armyNumber });
        if (!personnel) {
            return res.status(404).json({ error: 'Personnel not found' });
        }
        
        const isMatch = await bcrypt.compare(password, personnel.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const token = jwt.sign({ id: personnel._id }, process.env.JWT_SECRET, { expiresIn: '8h' });
        res.json({ success: true, token });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Personnel CRUD
app.post('/api/personnel/register', upload.single('passport'), async (req, res) => {
    try {
        const data = req.body;
        
        // Check if personnel already exists
        const existingPersonnel = await Personnel.findOne({ armyNumber: data.armyNumber });
        if (existingPersonnel) {
            return res.status(400).json({ error: 'Personnel with this army number already exists' });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(data.password, 10);
        
        // Create new personnel
        const personnel = new Personnel({
            armyNumber: data.armyNumber,
            rank: data.rank,
            firstName: data.firstName,
            middleName: data.middleName,
            lastName: data.lastName,
            passport: req.file ? `/uploads/${req.file.filename}` : null,
            enlistmentType: data.enlistmentType,
            courseIntake: data.courseIntake,
            gender: data.gender,
            dob: data.dob,
            nin: data.nin,
            genotype: data.genotype,
            bloodGroup: data.bloodGroup,
            enlistmentDate: data.enlistmentDate,
            lastPromotionDate: data.lastPromotionDate,
            tosDate: data.tosDate,
            tradeClassification: data.tradeClassification,
            coursesAttended: Array.isArray(data['courses-attended']) ? 
                data['courses-attended'] : 
                [data['courses-attended']].filter(c => c),
            educationQualification: data.educationQualification,
            corps: data.corps,
            currentUnit: data.currentUnit,
            lastUnits: data.lastUnits,
            howDeployed: data.howDeployed,
            currentDeployment: data.currentDeployment,
            phoneNumber: data.phoneNumber,
            operationsAttended: data.operationsAttended,
            firstNokName: data.firstNokName,
            firstNokRelationship: data.firstNokRelationship,
            firstNokPhone: data.firstNokPhone,
            secondNokName: data.secondNokName,
            secondNokRelationship: data.secondNokRelationship,
            secondNokPhone: data.secondNokPhone,
            maritalStatus: data.maritalStatus,
            religion: data.religion,
            stateOrigin: data.stateOrigin,
            lga: data.lga,
            deploymentHistory: data['deployment-unit'] ? 
                data['deployment-unit'].map((unit, i) => ({
                    unit,
                    position: data['deployment-position'][i],
                    from: data['deployment-from'][i],
                    to: data['deployment-to'][i]
                })) : [],
            leaveHistory: data['leave-type'] ? 
                data['leave-type'].map((type, i) => ({
                    type,
                    from: data['leave-from'][i],
                    to: data['leave-to'][i],
                    days: data['leave-days'][i],
                    location: data['leave-location'][i]
                })) : [],
            password: hashedPassword
        });
        
        await personnel.save();
        
        res.json({ success: true, message: 'Personnel registered successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/personnel', authenticateAdmin, async (req, res) => {
    try {
        const personnel = await Personnel.find({}, 'armyNumber rank firstName middleName lastName corps currentUnit');
        res.json(personnel);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/personnel/:id', authenticateAdmin, async (req, res) => {
    try {
        const personnel = await Personnel.findById(req.params.id);
        if (!personnel) {
            return res.status(404).json({ error: 'Personnel not found' });
        }
        res.json(personnel);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/api/personnel/:id', authenticateAdmin, upload.single('passport'), async (req, res) => {
    try {
        const data = req.body;
        const personnel = await Personnel.findById(req.params.id);
        
        if (!personnel) {
            return res.status(404).json({ error: 'Personnel not found' });
        }
        
        // Update fields
        Object.keys(data).forEach(key => {
            if (key !== 'password' && key !== 'passport' && data[key] !== undefined) {
                personnel[key] = data[key];
            }
        });
        
        if (req.file) {
            personnel.passport = `/uploads/${req.file.filename}`;
        }
        
        if (data.password) {
            personnel.password = await bcrypt.hash(data.password, 10);
        }
        
        await personnel.save();
        
        res.json({ success: true, message: 'Personnel updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Command CRUD
app.post('/api/command/register', upload.single('command-passport'), async (req, res) => {
    try {
        const data = req.body;
        
        const command = new Command({
            armyNumber: data['command-army-number'],
            rank: data['command-rank'],
            name: data['command-name'],
            passport: req.file ? `/uploads/${req.file.filename}` : null,
            appointment: data['command-appointment'],
            appointmentDate: data['command-appointment-date'],
            appointmentEndDate: data['command-appointment-end'],
            biography: data['command-biography']
        });
        
        await command.save();
        
        res.json({ success: true, message: 'Command registered successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/command', async (req, res) => {
    try {
        const commands = await Command.find({});
        res.json(commands);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/command/:id', async (req, res) => {
    try {
        const command = await Command.findById(req.params.id);
        if (!command) {
            return res.status(404).json({ error: 'Command not found' });
        }
        res.json(command);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/api/command/:id', upload.single('command-passport'), async (req, res) => {
    try {
        const data = req.body;
        const command = await Command.findById(req.params.id);
        
        if (!command) {
            return res.status(404).json({ error: 'Command not found' });
        }
        
        // Update fields
        command.armyNumber = data['command-army-number'] || command.armyNumber;
        command.rank = data['command-rank'] || command.rank;
        command.name = data['command-name'] || command.name;
        command.appointment = data['command-appointment'] || command.appointment;
        command.appointmentDate = data['command-appointment-date'] || command.appointmentDate;
        command.appointmentEndDate = data['command-appointment-end'] || command.appointmentEndDate;
        command.biography = data['command-biography'] || command.biography;
        
        if (req.file) {
            command.passport = `/uploads/${req.file.filename}`;
        }
        
        await command.save();
        
        res.json({ success: true, message: 'Command updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Dashboard stats
app.get('/api/personnel/stats', authenticateAdmin, async (req, res) => {
    try {
        const totalPersonnel = await Personnel.countDocuments();
        const totalOfficers = await Personnel.countDocuments({ 
            rank: { 
                $in: ['Gen', 'Lt Gen', 'Maj Gen', 'Brig Gen', 'Col', 'Lt Col', 'Maj', 'Capt', 'Lt', '2Lt'] 
            } 
        });
        const totalSoldiers = totalPersonnel - totalOfficers;
        const totalCommanders = await Command.countDocuments({ appointmentEndDate: null });
        
        // Group by corps
        const corpsDistribution = await Personnel.aggregate([
            { $group: { _id: '$corps', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        
        const corpsData = {};
        corpsDistribution.forEach(item => {
            corpsData[item._id] = item.count;
        });
        
        res.json({
            totalPersonnel,
            totalOfficers,
            totalSoldiers,
            totalCommanders,
            corpsDistribution: corpsData
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Personnel PDF generation
app.get('/api/personnel/pdf/:id', async (req, res) => {
    try {
        const personnel = await Personnel.findById(req.params.id);
        if (!personnel) {
            return res.status(404).json({ error: 'Personnel not found' });
        }
        
        // Create a new PDF document
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([600, 800]);
        
        // Draw logos
        const serviceLogoBytes = fs.readFileSync('images/service-logo.png');
        const serviceLogoImage = await pdfDoc.embedPng(serviceLogoBytes);
        page.drawImage(serviceLogoImage, {
            x: 50,
            y: 700,
            width: 100,
            height: 100
        });
        
        const unitLogoBytes = fs.readFileSync('images/unit-logo.png');
        const unitLogoImage = await pdfDoc.embedPng(unitLogoBytes);
        page.drawImage(unitLogoImage, {
            x: 450,
            y: 700,
            width: 100,
            height: 100
        });
        
        // Draw title
        page.drawText('4 Brigade Personnel Record', {
            x: 200,
            y: 750,
            size: 20,
            color: rgb(0, 0, 0.5)
        });
        
        // Draw personnel photo if available
        if (personnel.passport) {
            try {
                const passportBytes = fs.readFileSync(personnel.passport.substring(1));
                const passportImage = await pdfDoc.embedJpg(passportBytes);
                page.drawImage(passportImage, {
                    x: 250,
                    y: 600,
                    width: 100,
                    height: 120
                });
            } catch (err) {
                console.error('Error embedding passport photo:', err);
            }
        }
        
        // Draw personnel info
        page.drawText(`Name: ${personnel.rank} ${personnel.lastName} ${personnel.firstName} ${personnel.middleName || ''}`, {
            x: 50,
            y: 650,
            size: 14
        });
        
        page.drawText(`Army Number: ${personnel.armyNumber}`, {
            x: 50,
            y: 630,
            size: 12
        });
        
        page.drawText(`Corps: ${personnel.corps}`, {
            x: 50,
            y: 610,
            size: 12
        });
        
        page.drawText(`Current Unit: ${personnel.currentUnit}`, {
            x: 50,
            y: 590,
            size: 12
        });
        
        // Add more fields as needed...
        
        const pdfBytes = await pdfDoc.save();
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=personnel_${personnel.armyNumber}.pdf`);
        res.send(pdfBytes);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Personnel self PDF
app.get('/api/personnel/pdf/me', authenticatePersonnel, async (req, res) => {
    try {
        const personnel = await Personnel.findById(req.personnelId);
        if (!personnel) {
            return res.status(404).json({ error: 'Personnel not found' });
        }
        
        // Similar PDF generation as above
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([600, 800]);
        
        // Draw logos
        const serviceLogoBytes = fs.readFileSync('images/service-logo.png');
        const serviceLogoImage = await pdfDoc.embedPng(serviceLogoBytes);
        page.drawImage(serviceLogoImage, {
            x: 50,
            y: 700,
            width: 100,
            height: 100
        });
        
        const unitLogoBytes = fs.readFileSync('images/unit-logo.png');
        const unitLogoImage = await pdfDoc.embedPng(unitLogoBytes);
        page.drawImage(unitLogoImage, {
            x: 450,
            y: 700,
            width: 100,
            height: 100
        });
        
        // Draw title
        page.drawText('4 Brigade Personnel Record', {
            x: 200,
            y: 750,
            size: 20,
            color: rgb(0, 0, 0.5)
        });
        
        // Draw personnel photo if available
        if (personnel.passport) {
            try {
                const passportBytes = fs.readFileSync(personnel.passport.substring(1));
                const passportImage = await pdfDoc.embedJpg(passportBytes);
                page.drawImage(passportImage, {
                    x: 250,
                    y: 600,
                    width: 100,
                    height: 120
                });
            } catch (err) {
                console.error('Error embedding passport photo:', err);
            }
        }
        
        // Draw personnel info
        page.drawText(`Name: ${personnel.rank} ${personnel.lastName} ${personnel.firstName} ${personnel.middleName || ''}`, {
            x: 50,
            y: 650,
            size: 14
        });
        
        page.drawText(`Army Number: ${personnel.armyNumber}`, {
            x: 50,
            y: 630,
            size: 12
        });
        
        // Add all other fields...
        
        const pdfBytes = await pdfDoc.save();
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=my_personnel_record.pdf`);
        res.send(pdfBytes);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Export to Excel
app.get('/api/personnel/export', authenticateAdmin, async (req, res) => {
    try {
        const personnel = await Personnel.find({});
        
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Personnel');
        
        // Add headers
        worksheet.columns = [
            { header: 'Army Number', key: 'armyNumber', width: 15 },
            { header: 'Rank', key: 'rank', width: 15 },
            { header: 'Last Name', key: 'lastName', width: 20 },
            { header: 'First Name', key: 'firstName', width: 20 },
            { header: 'Middle Name', key: 'middleName', width: 20 },
            { header: 'Corps', key: 'corps', width: 20 },
            { header: 'Current Unit', key: 'currentUnit', width: 20 },
            { header: 'Current Deployment', key: 'currentDeployment', width: 25 },
            { header: 'Phone Number', key: 'phoneNumber', width: 15 },
            { header: 'Date of Enlistment', key: 'enlistmentDate', width: 15 }
        ];
        
        // Add data
        personnel.forEach(p => {
            worksheet.addRow({
                armyNumber: p.armyNumber,
                rank: p.rank,
                lastName: p.lastName,
                firstName: p.firstName,
                middleName: p.middleName,
                corps: p.corps,
                currentUnit: p.currentUnit,
                currentDeployment: p.currentDeployment,
                phoneNumber: p.phoneNumber,
                enlistmentDate: new Date(p.enlistmentDate).toLocaleDateString()
            });
        });
        
        // Set response headers
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=4brigade_personnel.xlsx');
        
        // Write to response
        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get current personnel data
app.get('/api/personnel/me', authenticatePersonnel, async (req, res) => {
    try {
        const personnel = await Personnel.findById(req.personnelId);
        if (!personnel) {
            return res.status(404).json({ error: 'Personnel not found' });
        }
        
        // Don't send password
        const personnelData = personnel.toObject();
        delete personnelData.password;
        
        res.json(personnelData);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Additional stats for dashboard
app.get('/api/personnel/stats', authenticateAdmin, async (req, res) => {
    try {
        const totalPersonnel = await Personnel.countDocuments();
        const totalOfficers = await Personnel.countDocuments({ 
            rank: { 
                $in: ['Gen', 'Lt Gen', 'Maj Gen', 'Brig Gen', 'Col', 'Lt Col', 'Maj', 'Capt', 'Lt', '2Lt'] 
            } 
        });
        const totalSoldiers = totalPersonnel - totalOfficers;
        const totalCommanders = await Command.countDocuments({ appointmentEndDate: null });
        
        // Group by corps
        const corpsDistribution = await Personnel.aggregate([
            { $group: { _id: '$corps', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        
        // Group by rank
        const rankDistribution = await Personnel.aggregate([
            { $group: { _id: '$rank', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        
        // Group by unit
        const unitDistribution = await Personnel.aggregate([
            { $group: { _id: '$currentUnit', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        
        // Group by enlistment type
        const enlistmentDistribution = await Personnel.aggregate([
            { $group: { _id: '$enlistmentType', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        
        // Group by gender
        const genderDistribution = await Personnel.aggregate([
            { $group: { _id: '$gender', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        
        // Convert to object format for charts
        const corpsData = {};
        corpsDistribution.forEach(item => {
            corpsData[item._id] = item.count;
        });
        
        const rankData = {};
        rankDistribution.forEach(item => {
            rankData[item._id] = item.count;
        });
        
        const unitData = {};
        unitDistribution.forEach(item => {
            unitData[item._id] = item.count;
        });
        
        const enlistmentData = {};
        enlistmentDistribution.forEach(item => {
            enlistmentData[item._id] = item.count;
        });
        
        const genderData = {};
        genderDistribution.forEach(item => {
            genderData[item._id] = item.count;
        });
        
        res.json({
            totalPersonnel,
            totalOfficers,
            totalSoldiers,
            totalCommanders,
            corpsDistribution: corpsData,
            rankDistribution: rankData,
            unitDistribution: unitData,
            enlistmentDistribution: enlistmentData,
            genderDistribution: genderData
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Generate reports
app.get('/api/reports/generate', authenticateAdmin, async (req, res) => {
    try {
        // In a real application, you would generate comprehensive reports
        // This is a simplified version that just exports all data to Excel
        
        const personnel = await Personnel.find({});
        const commands = await Command.find({});
        
        const workbook = new ExcelJS.Workbook();
        
        // Personnel sheet
        const personnelSheet = workbook.addWorksheet('Personnel');
        personnelSheet.columns = [
            { header: 'Army Number', key: 'armyNumber', width: 15 },
            { header: 'Rank', key: 'rank', width: 15 },
            { header: 'Last Name', key: 'lastName', width: 20 },
            { header: 'First Name', key: 'firstName', width: 20 },
            { header: 'Middle Name', key: 'middleName', width: 20 },
            { header: 'Corps', key: 'corps', width: 20 },
            { header: 'Current Unit', key: 'currentUnit', width: 20 },
            { header: 'Current Deployment', key: 'currentDeployment', width: 25 },
            { header: 'Phone Number', key: 'phoneNumber', width: 15 },
            { header: 'Date of Enlistment', key: 'enlistmentDate', width: 15 }
        ];
        
        personnel.forEach(p => {
            personnelSheet.addRow({
                armyNumber: p.armyNumber,
                rank: p.rank,
                lastName: p.lastName,
                firstName: p.firstName,
                middleName: p.middleName,
                corps: p.corps,
                currentUnit: p.currentUnit,
                currentDeployment: p.currentDeployment,
                phoneNumber: p.phoneNumber,
                enlistmentDate: new Date(p.enlistmentDate).toLocaleDateString()
            });
        });
        
        // Command sheet
        const commandSheet = workbook.addWorksheet('Command');
        commandSheet.columns = [
            { header: 'Army Number', key: 'armyNumber', width: 15 },
            { header: 'Rank', key: 'rank', width: 15 },
            { header: 'Name', key: 'name', width: 30 },
            { header: 'Appointment', key: 'appointment', width: 25 },
            { header: 'Appointment Date', key: 'appointmentDate', width: 15 },
            { header: 'Appointment End Date', key: 'appointmentEndDate', width: 15 },
            { header: 'Status', key: 'status', width: 15 }
        ];
        
        commands.forEach(c => {
            commandSheet.addRow({
                armyNumber: c.armyNumber,
                rank: c.rank,
                name: c.name,
                appointment: c.appointment,
                appointmentDate: new Date(c.appointmentDate).toLocaleDateString(),
                appointmentEndDate: c.appointmentEndDate ? new Date(c.appointmentEndDate).toLocaleDateString() : 'Current',
                status: c.appointmentEndDate ? 'Past' : 'Current'
            });
        });
        
        // Stats sheet
        const stats = await Personnel.aggregate([
            { 
                $group: { 
                    _id: null,
                    totalPersonnel: { $sum: 1 },
                    officers: { 
                        $sum: { 
                            $cond: [
                                { $in: ["$rank", ["Gen", "Lt Gen", "Maj Gen", "Brig Gen", "Col", "Lt Col", "Maj", "Capt", "Lt", "2Lt"]] },
                                1, 
                                0 
                            ] 
                        } 
                    },
                    soldiers: { 
                        $sum: { 
                            $cond: [
                                { $in: ["$rank", ["Gen", "Lt Gen", "Maj Gen", "Brig Gen", "Col", "Lt Col", "Maj", "Capt", "Lt", "2Lt"]] },
                                0, 
                                1 
                            ] 
                        } 
                    }
                } 
            }
        ]);
        
        const statsSheet = workbook.addWorksheet('Statistics');
        statsSheet.columns = [
            { header: 'Metric', key: 'metric', width: 25 },
            { header: 'Value', key: 'value', width: 15 }
        ];
        
        if (stats.length > 0) {
            const stat = stats[0];
            statsSheet.addRow({ metric: 'Total Personnel', value: stat.totalPersonnel });
            statsSheet.addRow({ metric: 'Officers', value: stat.officers });
            statsSheet.addRow({ metric: 'Soldiers', value: stat.soldiers });
            statsSheet.addRow({ metric: 'Commanders', value: await Command.countDocuments({ appointmentEndDate: null }) });
        }
        
        // Create a zip file with the Excel report
        // In a real application, you might use archiver or similar library
        // For simplicity, we'll just send the Excel file
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=4brigade_monthly_report.xlsx');
        
        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});