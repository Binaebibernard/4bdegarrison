document.addEventListener('DOMContentLoaded', function() {
    // Check if personnel is logged in
    const token = localStorage.getItem('personnelToken');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }
    
    // Logout
    document.getElementById('logout').addEventListener('click', function(e) {
        e.preventDefault();
        localStorage.removeItem('personnelToken');
        window.location.href = 'index.html';
    });
    
    // Download PDF
    document.getElementById('download-pdf').addEventListener('click', function() {
        downloadPersonnelPDF();
    });
    
    // Load personnel data
    loadPersonnelData();
});

function loadPersonnelData() {
    fetch('/api/personnel/me', {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('personnelToken')}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            alert(data.error);
            window.location.href = 'index.html';
            return;
        }
        
        // Basic info
        document.getElementById('profile-photo').src = data.passport || 'images/default-profile.jpg';
        document.getElementById('personnel-name').textContent = `${data.rank} ${data.lastName} ${data.firstName} ${data.middleName || ''}`;
        document.getElementById('personnel-rank').textContent = data.rank;
        document.getElementById('personnel-army-number').textContent = data.armyNumber;
        document.getElementById('personnel-corps').textContent = data.corps;
        document.getElementById('personnel-unit').textContent = data.currentUnit;
        document.getElementById('personnel-deployment').textContent = data.currentDeployment;
        
        // Personal information
        document.getElementById('enlistment-type').textContent = data.enlistmentType;
        document.getElementById('course-intake').textContent = data.courseIntake;
        document.getElementById('gender').textContent = data.gender;
        document.getElementById('dob').textContent = new Date(data.dob).toLocaleDateString();
        document.getElementById('nin').textContent = data.nin;
        document.getElementById('genotype').textContent = data.genotype;
        document.getElementById('blood-group').textContent = data.bloodGroup;
        document.getElementById('enlistment-date').textContent = new Date(data.enlistmentDate).toLocaleDateString();
        document.getElementById('last-promotion-date').textContent = new Date(data.lastPromotionDate).toLocaleDateString();
        document.getElementById('tos-date').textContent = new Date(data.tosDate).toLocaleDateString();
        document.getElementById('trade-classification').textContent = data.tradeClassification;
        document.getElementById('education-qualification').textContent = data.educationQualification;
        
        // Courses attended
        const coursesContainer = document.getElementById('courses-attended');
        coursesContainer.innerHTML = '';
        if (data.coursesAttended && data.coursesAttended.length > 0) {
            const ul = document.createElement('ul');
            data.coursesAttended.forEach(course => {
                const li = document.createElement('li');
                li.textContent = course;
                ul.appendChild(li);
            });
            coursesContainer.appendChild(ul);
        } else {
            coursesContainer.textContent = 'No courses recorded';
        }
        
        // Contact information
        document.getElementById('phone-number').textContent = data.phoneNumber;
        document.getElementById('marital-status').textContent = data.maritalStatus;
        document.getElementById('religion').textContent = data.religion;
        document.getElementById('state-origin').textContent = data.stateOrigin;
        document.getElementById('lga').textContent = data.lga;
        
        // Next of kin
        document.getElementById('first-nok-name').textContent = data.firstNokName;
        document.getElementById('first-nok-relationship').textContent = data.firstNokRelationship;
        document.getElementById('first-nok-phone').textContent = data.firstNokPhone;
        document.getElementById('second-nok-name').textContent = data.secondNokName;
        document.getElementById('second-nok-relationship').textContent = data.secondNokRelationship;
        document.getElementById('second-nok-phone').textContent = data.secondNokPhone;
        
        // Service information
        document.getElementById('last-units').textContent = data.lastUnits || 'No previous units recorded';
        document.getElementById('how-deployed').textContent = data.howDeployed;
        document.getElementById('operations-attended').textContent = data.operationsAttended || 'No operations recorded';
        
        // Deployment history
        const deploymentTable = document.querySelector('#deployment-history tbody');
        deploymentTable.innerHTML = '';
        if (data.deploymentHistory && data.deploymentHistory.length > 0) {
            data.deploymentHistory.forEach(deployment => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${deployment.unit}</td>
                    <td>${deployment.position}</td>
                    <td>${new Date(deployment.from).toLocaleDateString()}</td>
                    <td>${deployment.to ? new Date(deployment.to).toLocaleDateString() : 'Present'}</td>
                `;
                deploymentTable.appendChild(row);
            });
        } else {
            const row = document.createElement('tr');
            row.innerHTML = '<td colspan="4">No deployment history recorded</td>';
            deploymentTable.appendChild(row);
        }
        
        // Leave history
        const leaveTable = document.querySelector('#leave-history tbody');
        leaveTable.innerHTML = '';
        if (data.leaveHistory && data.leaveHistory.length > 0) {
            data.leaveHistory.forEach(leave => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${leave.type}</td>
                    <td>${new Date(leave.from).toLocaleDateString()}</td>
                    <td>${new Date(leave.to).toLocaleDateString()}</td>
                    <td>${leave.days}</td>
                    <td>${leave.location}</td>
                `;
                leaveTable.appendChild(row);
            });
        } else {
            const row = document.createElement('tr');
            row.innerHTML = '<td colspan="5">No leave history recorded</td>';
            leaveTable.appendChild(row);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Failed to load personnel data');
    });
}

function downloadPersonnelPDF() {
    fetch('/api/personnel/pdf/me', {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('personnelToken')}`
        }
    })
    .then(response => response.blob())
    .then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'my_personnel_record.pdf';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Failed to download PDF');
    });
}