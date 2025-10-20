document.addEventListener('DOMContentLoaded', function() {
    let currentPage = 1;
    const itemsPerPage = 10;
    let totalPages = 1;
    let allPersonnel = [];
    
    // Load initial data
    loadPersonnelData();
    
    // Pagination controls
    document.getElementById('prev-page').addEventListener('click', function() {
        if (currentPage > 1) {
            currentPage--;
            renderPersonnelTable();
            updatePaginationControls();
        }
    });
    
    document.getElementById('next-page').addEventListener('click', function() {
        if (currentPage < totalPages) {
            currentPage++;
            renderPersonnelTable();
            updatePaginationControls();
        }
    });
    
    // Search and filter functionality
    document.getElementById('search-personnel').addEventListener('input', filterPersonnel);
    document.getElementById('filter-rank').addEventListener('change', filterPersonnel);
    document.getElementById('filter-corps').addEventListener('change', filterPersonnel);
    document.getElementById('filter-unit').addEventListener('change', filterPersonnel);
});

function loadPersonnelData() {
    fetch('/api/personnel')
        .then(response => response.json())
        .then(data => {
            allPersonnel = data;
            totalPages = Math.ceil(data.length / itemsPerPage);
            renderPersonnelTable();
            updatePaginationControls();
        })
        .catch(error => {
            console.error('Error loading personnel data:', error);
            alert('Failed to load personnel data');
        });
}

function renderPersonnelTable() {
    const tableBody = document.querySelector('#personnel-table tbody');
    tableBody.innerHTML = '';
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, filteredPersonnel.length);
    
    for (let i = startIndex; i < endIndex; i++) {
        const personnel = filteredPersonnel[i];
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${personnel.armyNumber}</td>
            <td>${personnel.rank}</td>
            <td>${personnel.lastName} ${personnel.firstName} ${personnel.middleName || ''}</td>
            <td>${personnel.corps}</td>
            <td>${personnel.currentUnit}</td>
            <td>${personnel.currentDeployment}</td>
            <td>
                <button class="action-btn view-btn" data-id="${personnel._id}">View</button>
                <button class="action-btn pdf-btn" data-id="${personnel._id}">PDF</button>
            </td>
        `;
        tableBody.appendChild(row);
    }
    
    // Add event listeners to buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            viewPersonnelDetails(this.getAttribute('data-id'));
        });
    });
    
    document.querySelectorAll('.pdf-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            generatePersonnelPDF(this.getAttribute('data-id'));
        });
    });
}

function updatePaginationControls() {
    document.getElementById('page-info').textContent = `Page ${currentPage} of ${totalPages}`;
    document.getElementById('prev-page').disabled = currentPage === 1;
    document.getElementById('next-page').disabled = currentPage === totalPages;
}

function filterPersonnel() {
    const searchTerm = document.getElementById('search-personnel').value.toLowerCase();
    const rankFilter = document.getElementById('filter-rank').value;
    const corpsFilter = document.getElementById('filter-corps').value;
    const unitFilter = document.getElementById('filter-unit').value;
    
    filteredPersonnel = allPersonnel.filter(personnel => {
        const matchesSearch = !searchTerm || 
            personnel.armyNumber.toLowerCase().includes(searchTerm) ||
            personnel.lastName.toLowerCase().includes(searchTerm) ||
            personnel.firstName.toLowerCase().includes(searchTerm);
        
        const matchesRank = !rankFilter || personnel.rank === rankFilter;
        const matchesCorps = !corpsFilter || personnel.corps === corpsFilter;
        const matchesUnit = !unitFilter || personnel.currentUnit === unitFilter;
        
        return matchesSearch && matchesRank && matchesCorps && matchesUnit;
    });
    
    currentPage = 1;
    totalPages = Math.ceil(filteredPersonnel.length / itemsPerPage);
    renderPersonnelTable();
    updatePaginationControls();
}

function viewPersonnelDetails(personnelId) {
    fetch(`/api/personnel/${personnelId}`)
        .then(response => response.json())
        .then(personnel => {
            // Create a modal to display detailed information
            const modal = document.createElement('div');
            modal.style.position = 'fixed';
            modal.style.top = '0';
            modal.style.left = '0';
            modal.style.width = '100%';
            modal.style.height = '100%';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
            modal.style.display = 'flex';
            modal.style.justifyContent = 'center';
            modal.style.alignItems = 'center';
            modal.style.zIndex = '1000';
            
            modal.innerHTML = `
                <div style="background: linear-gradient(135deg, #00008B, #000000);
                            padding: 30px;
                            border-radius: 10px;
                            border: 2px solid gold;
                            max-width: 800px;
                            max-height: 90vh;
                            overflow-y: auto;
                            position: relative;">
                    <span style="position: absolute; top: 10px; right: 10px; 
                                color: white; font-size: 24px; cursor: pointer;"
                          onclick="this.parentElement.parentElement.remove()">&times;</span>
                    <h2 style="color: gold; text-align: center; margin-bottom: 20px;">
                        ${personnel.rank} ${personnel.lastName} ${personnel.firstName} ${personnel.middleName || ''}
                    </h2>
                    <div style="display: flex; gap: 30px; margin-bottom: 20px;">
                        <img src="${personnel.passport || 'images/default-profile.jpg'}" 
                             alt="${personnel.lastName}" 
                             style="width: 200px; height: 250px; object-fit: cover; border: 2px solid gold;">
                        <div>
                            <p><strong>Army Number:</strong> ${personnel.armyNumber}</p>
                            <p><strong>Corps:</strong> ${personnel.corps}</p>
                            <p><strong>Current Unit:</strong> ${personnel.currentUnit}</p>
                            <p><strong>Current Deployment:</strong> ${personnel.currentDeployment}</p>
                            <p><strong>Phone Number:</strong> ${personnel.phoneNumber}</p>
                        </div>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 20px;">
                        <div>
                            <h3 style="color: gold; border-bottom: 1px solid gold; padding-bottom: 5px;">Personal Info</h3>
                            <p><strong>Date of Birth:</strong> ${new Date(personnel.dob).toLocaleDateString()}</p>
                            <p><strong>Gender:</strong> ${personnel.gender}</p>
                            <p><strong>Genotype:</strong> ${personnel.genotype}</p>
                            <p><strong>Blood Group:</strong> ${personnel.bloodGroup}</p>
                            <p><strong>Marital Status:</strong> ${personnel.maritalStatus}</p>
                            <p><strong>Religion:</strong> ${personnel.religion}</p>
                            <p><strong>State of Origin:</strong> ${personnel.stateOrigin}</p>
                            <p><strong>LGA:</strong> ${personnel.lga}</p>
                        </div>
                        <div>
                            <h3 style="color: gold; border-bottom: 1px solid gold; padding-bottom: 5px;">Service Info</h3>
                            <p><strong>Type of Enlistment:</strong> ${personnel.enlistmentType}</p>
                            <p><strong>Course/Intake:</strong> ${personnel.courseIntake}</p>
                            <p><strong>Date of Enlistment:</strong> ${new Date(personnel.enlistmentDate).toLocaleDateString()}</p>
                            <p><strong>Date of Last Promotion:</strong> ${new Date(personnel.lastPromotionDate).toLocaleDateString()}</p>
                            <p><strong>Date TOS:</strong> ${new Date(personnel.tosDate).toLocaleDateString()}</p>
                            <p><strong>Trade Classification:</strong> ${personnel.tradeClassification}</p>
                            <p><strong>Educational Qualification:</strong> ${personnel.educationQualification}</p>
                        </div>
                    </div>
                    <div style="margin-top: 20px;">
                        <h3 style="color: gold; border-bottom: 1px solid gold; padding-bottom: 5px;">Next of Kin</h3>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                            <div>
                                <p><strong>First Next of Kin:</strong> ${personnel.firstNokName}</p>
                                <p><strong>Relationship:</strong> ${personnel.firstNokRelationship}</p>
                                <p><strong>Phone Number:</strong> ${personnel.firstNokPhone}</p>
                            </div>
                            <div>
                                <p><strong>Second Next of Kin:</strong> ${personnel.secondNokName}</p>
                                <p><strong>Relationship:</strong> ${personnel.secondNokRelationship}</p>
                                <p><strong>Phone Number:</strong> ${personnel.secondNokPhone}</p>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
        })
        .catch(error => {
            console.error('Error fetching personnel details:', error);
            alert('Failed to load personnel details');
        });
}

function generatePersonnelPDF(personnelId) {
    fetch(`/api/personnel/pdf/${personnelId}`)
        .then(response => response.blob())
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `personnel_${personnelId}.pdf`;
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