document.addEventListener('DOMContentLoaded', function() {
    // Navigation
    const navLinks = document.querySelectorAll('.nav-link');
    const formSections = document.querySelectorAll('.form-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class from all links and sections
            navLinks.forEach(navLink => navLink.classList.remove('active'));
            formSections.forEach(section => section.classList.remove('active'));
            
            // Add active class to clicked link and corresponding section
            this.classList.add('active');
            const sectionId = this.getAttribute('data-section');
            document.getElementById(sectionId).classList.add('active');
            
            // Load data if needed
            if (sectionId === 'dashboard') {
                loadDashboardData();
            } else if (sectionId === 'view-personnel') {
                loadPersonnelData();
            } else if (sectionId === 'chronicle-command') {
                loadCommandData();
            }
        });
    });
    
    // Logout
    document.getElementById('logout').addEventListener('click', function(e) {
        e.preventDefault();
        localStorage.removeItem('adminToken');
        window.location.href = 'index.html';
    });
    
    // Personnel Form
    const personnelForm = document.getElementById('personnel-form');
    const passportInput = document.getElementById('passport');
    const passportPreview = document.getElementById('passport-preview');
    
    passportInput.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                passportPreview.src = e.target.result;
                passportPreview.style.display = 'block';
            }
            reader.readAsDataURL(file);
        }
    });
    
    // Add Course
    document.getElementById('add-course').addEventListener('click', function() {
        const coursesContainer = document.getElementById('courses-container');
        const courseItem = document.createElement('div');
        courseItem.className = 'course-item';
        courseItem.innerHTML = `
            <input type="text" name="courses-attended[]" class="course-input">
            <button type="button" class="remove-course">Remove</button>
        `;
        coursesContainer.appendChild(courseItem);
        
        // Add event listener to remove button
        courseItem.querySelector('.remove-course').addEventListener('click', function() {
            coursesContainer.removeChild(courseItem);
        });
    });
    
    // Add Deployment
    document.getElementById('add-deployment').addEventListener('click', function() {
        const deploymentHistory = document.getElementById('deployment-history');
        const newRow = document.createElement('tr');
        newRow.innerHTML = `
            <td><input type="text" name="deployment-unit[]"></td>
            <td><input type="text" name="deployment-position[]"></td>
            <td><input type="date" name="deployment-from[]"></td>
            <td><input type="date" name="deployment-to[]"></td>
        `;
        deploymentHistory.appendChild(newRow);
    });
    
    // Add Leave
    document.getElementById('add-leave').addEventListener('click', function() {
        const leaveHistory = document.getElementById('leave-history');
        const newRow = document.createElement('tr');
        newRow.innerHTML = `
            <td><input type="text" name="leave-type[]"></td>
            <td><input type="date" name="leave-from[]"></td>
            <td><input type="date" name="leave-to[]"></td>
            <td><input type="number" name="leave-days[]"></td>
            <td><input type="text" name="leave-location[]"></td>
        `;
        leaveHistory.appendChild(newRow);
    });
    
    // Command Form
    const commandForm = document.getElementById('command-form');
    const commandPassportInput = document.getElementById('command-passport');
    const commandPassportPreview = document.getElementById('command-passport-preview');
    
    commandPassportInput.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                commandPassportPreview.src = e.target.result;
                commandPassportPreview.style.display = 'block';
            }
            reader.readAsDataURL(file);
        }
    });
    
    // Form Submission
    personnelForm.addEventListener('submit', function(e) {
        e.preventDefault();
        registerPersonnel();
    });
    
    commandForm.addEventListener('submit', function(e) {
        e.preventDefault();
        registerCommand();
    });
    
    // Export to Excel
    document.getElementById('export-excel').addEventListener('click', function() {
        exportToExcel();
    });
    
    // Initialize dashboard
    if (document.getElementById('dashboard').classList.contains('active')) {
        loadDashboardData();
    }
});

function loadDashboardData() {
    // Fetch data from backend
    fetch('/api/personnel/stats')
        .then(response => response.json())
        .then(data => {
            document.getElementById('total-personnel').textContent = data.totalPersonnel;
            document.getElementById('total-officers').textContent = data.totalOfficers;
            document.getElementById('total-soldiers').textContent = data.totalSoldiers;
            document.getElementById('total-commanders').textContent = data.totalCommanders;
            
            // Create chart
            createCorpsChart(data.corpsDistribution);
        })
        .catch(error => {
            console.error('Error loading dashboard data:', error);
        });
}

function createCorpsChart(corpsData) {
    const ctx = document.getElementById('corpsChart').getContext('2d');
    const labels = Object.keys(corpsData);
    const data = Object.values(corpsData);
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Personnel by Corps',
                data: data,
                backgroundColor: 'rgba(255, 215, 0, 0.7)',
                borderColor: 'rgba(255, 215, 0, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: 'white'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: 'white'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: 'white'
                    }
                }
            }
        }
    });
}

function loadPersonnelData() {
    fetch('/api/personnel')
        .then(response => response.json())
        .then(data => {
            const tableBody = document.querySelector('#personnel-table tbody');
            tableBody.innerHTML = '';
            
            data.forEach(personnel => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${personnel.armyNumber}</td>
                    <td>${personnel.rank}</td>
                    <td>${personnel.lastName} ${personnel.firstName} ${personnel.middleName || ''}</td>
                    <td>${personnel.corps}</td>
                    <td>${personnel.currentUnit}</td>
                    <td>
                        <button class="action-btn view-btn" data-id="${personnel._id}">View</button>
                        <button class="action-btn edit-btn" data-id="${personnel._id}">Edit</button>
                        <button class="action-btn pdf-btn" data-id="${personnel._id}">PDF</button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            
            // Add event listeners to buttons
            document.querySelectorAll('.view-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    viewPersonnel(this.getAttribute('data-id'));
                });
            });
            
            document.querySelectorAll('.edit-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    editPersonnel(this.getAttribute('data-id'));
                });
            });
            
            document.querySelectorAll('.pdf-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    generatePersonnelPDF(this.getAttribute('data-id'));
                });
            });
        })
        .catch(error => {
            console.error('Error loading personnel data:', error);
        });
}

function loadCommandData() {
    fetch('/api/command')
        .then(response => response.json())
        .then(data => {
            const tableBody = document.querySelector('#command-table tbody');
            tableBody.innerHTML = '';
            
            data.forEach(command => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${command.armyNumber}</td>
                    <td>${command.rank}</td>
                    <td>${command.name}</td>
                    <td>${command.appointment}</td>
                    <td>${new Date(command.appointmentDate).toLocaleDateString()}</td>
                    <td>${command.appointmentEndDate ? new Date(command.appointmentEndDate).toLocaleDateString() : 'Present'}</td>
                    <td>
                        <button class="action-btn view-command-btn" data-id="${command._id}">View</button>
                        <button class="action-btn edit-command-btn" data-id="${command._id}">Edit</button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            
            // Add event listeners to buttons
            document.querySelectorAll('.view-command-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    viewCommand(this.getAttribute('data-id'));
                });
            });
            
            document.querySelectorAll('.edit-command-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    editCommand(this.getAttribute('data-id'));
                });
            });
        })
        .catch(error => {
            console.error('Error loading command data:', error);
        });
}

function registerPersonnel() {
    const formData = new FormData(document.getElementById('personnel-form'));
    
    fetch('/api/personnel/register', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Personnel registered successfully');
            document.getElementById('personnel-form').reset();
            passportPreview.style.display = 'none';
            loadPersonnelData();
        } else {
            alert('Error: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Registration failed. Please try again.');
    });
}

function registerCommand() {
    const formData = new FormData(document.getElementById('command-form'));
    
    fetch('/api/command/register', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Command registered successfully');
            document.getElementById('command-form').reset();
            commandPassportPreview.style.display = 'none';
            loadCommandData();
        } else {
            alert('Error: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Registration failed. Please try again.');
    });
}

function viewPersonnel(id) {
    fetch(`/api/personnel/${id}`)
        .then(response => response.json())
        .then(data => {
            // Display personnel details in a modal or new page
            alert(`Viewing personnel: ${data.firstName} ${data.lastName}`);
            // In a real app, you would show more detailed information
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to load personnel details');
        });
}

function editPersonnel(id) {
    fetch(`/api/personnel/${id}`)
        .then(response => response.json())
        .then(data => {
            // Populate the form with existing data
            // This is a simplified version - in a real app, you would fill all fields
            document.getElementById('army-number').value = data.armyNumber;
            document.getElementById('rank').value = data.rank;
            document.getElementById('first-name').value = data.firstName;
            // ... fill all other fields ...
            
            // Switch to the register personnel section
            document.querySelector('.nav-link[data-section="register-personnel"]').click();
            
            // Change form to update mode
            const form = document.getElementById('personnel-form');
            form.dataset.mode = 'update';
            form.dataset.id = id;
            form.querySelector('button[type="submit"]').textContent = 'Update Personnel';
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to load personnel for editing');
        });
}

function generatePersonnelPDF(id) {
    fetch(`/api/personnel/pdf/${id}`)
        .then(response => response.blob())
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `personnel_${id}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to generate PDF');
        });
}

function viewCommand(id) {
    fetch(`/api/command/${id}`)
        .then(response => response.json())
        .then(data => {
            // Display command details in a modal or new page
            alert(`Viewing command: ${data.name} as ${data.appointment}`);
            // In a real app, you would show more detailed information
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to load command details');
        });
}

function editCommand(id) {
    fetch(`/api/command/${id}`)
        .then(response => response.json())
        .then(data => {
            // Populate the form with existing data
            document.getElementById('command-army-number').value = data.armyNumber;
            document.getElementById('command-rank').value = data.rank;
            document.getElementById('command-name').value = data.name;
            document.getElementById('command-appointment').value = data.appointment;
            document.getElementById('command-appointment-date').value = data.appointmentDate.split('T')[0];
            if (data.appointmentEndDate) {
                document.getElementById('command-appointment-end').value = data.appointmentEndDate.split('T')[0];
            }
            document.getElementById('command-biography').value = data.biography;
            
            // Switch to the register command section
            document.querySelector('.nav-link[data-section="register-command"]').click();
            
            // Change form to update mode
            const form = document.getElementById('command-form');
            form.dataset.mode = 'update';
            form.dataset.id = id;
            form.querySelector('button[type="submit"]').textContent = 'Update Command';
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to load command for editing');
        });
}

function exportToExcel() {
    fetch('/api/personnel/export')
        .then(response => response.blob())
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = '4brigade_personnel.xlsx';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to export data');
        });
}