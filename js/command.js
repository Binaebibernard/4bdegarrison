document.addEventListener('DOMContentLoaded', function() {
    const toggleViewBtn = document.getElementById('toggle-view');
    const tableView = document.querySelector('.table-container');
    const timelineView = document.getElementById('timeline-view');
    let currentView = 'table'; // 'table' or 'timeline'
    
    // Load command data
    loadCommandData();
    
    // Toggle between table and timeline views
    toggleViewBtn.addEventListener('click', function() {
        if (currentView === 'table') {
            tableView.style.display = 'none';
            timelineView.style.display = 'block';
            toggleViewBtn.textContent = 'Switch to Table View';
            currentView = 'timeline';
            renderTimelineView();
        } else {
            tableView.style.display = 'block';
            timelineView.style.display = 'none';
            toggleViewBtn.textContent = 'Switch to Timeline View';
            currentView = 'table';
        }
    });
    
    // Search and filter functionality
    document.getElementById('search-command').addEventListener('input', filterCommands);
    document.getElementById('filter-appointment').addEventListener('change', filterCommands);
    document.getElementById('filter-status').addEventListener('change', filterCommands);
});

function loadCommandData() {
    fetch('/api/command')
        .then(response => response.json())
        .then(data => {
            renderTableView(data);
            // Store the data for timeline view
            window.commandData = data;
        })
        .catch(error => {
            console.error('Error loading command data:', error);
            alert('Failed to load command data');
        });
}

function renderTableView(data) {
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
                <button class="action-btn view-btn" data-id="${command._id}">View</button>
            </td>
        `;
        tableBody.appendChild(row);
    });
    
    // Add event listeners to view buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            viewCommandDetails(this.getAttribute('data-id'));
        });
    });
}

function renderTimelineView() {
    const timeline = document.getElementById('timeline-view');
    timeline.innerHTML = '';
    
    // Sort commands by appointment date
    const sortedCommands = [...window.commandData].sort((a, b) => 
        new Date(a.appointmentDate) - new Date(b.appointmentDate));
    
    // Create timeline items
    sortedCommands.forEach((command, index) => {
        const isLeft = index % 2 === 0;
        const commandCard = document.createElement('div');
        commandCard.className = `command-card ${isLeft ? 'left' : 'right'}`;
        
        commandCard.innerHTML = `
            <div class="command-content">
                <img src="${command.passport || 'images/default-profile.jpg'}" alt="${command.name}" class="command-photo">
                <div class="command-info">
                    <h3>${command.rank} ${command.name}</h3>
                    <p><strong>Army Number:</strong> ${command.armyNumber}</p>
                    <p><strong>Appointment:</strong> ${command.appointment}</p>
                    <p class="command-period">
                        ${new Date(command.appointmentDate).toLocaleDateString()} - 
                        ${command.appointmentEndDate ? new Date(command.appointmentEndDate).toLocaleDateString() : 'Present'}
                    </p>
                </div>
                <div class="command-bio">
                    <p>${command.biography}</p>
                </div>
            </div>
        `;
        
        timeline.appendChild(commandCard);
    });
}

function filterCommands() {
    const searchTerm = document.getElementById('search-command').value.toLowerCase();
    const appointmentFilter = document.getElementById('filter-appointment').value;
    const statusFilter = document.getElementById('filter-status').value;
    
    fetch('/api/command')
        .then(response => response.json())
        .then(data => {
            let filteredData = data;
            
            // Apply filters
            if (searchTerm) {
                filteredData = filteredData.filter(command => 
                    command.name.toLowerCase().includes(searchTerm) || 
                    command.armyNumber.toLowerCase().includes(searchTerm));
            }
            
            if (appointmentFilter) {
                filteredData = filteredData.filter(command => 
                    command.appointment === appointmentFilter);
            }
            
            if (statusFilter) {
                if (statusFilter === 'current') {
                    filteredData = filteredData.filter(command => !command.appointmentEndDate);
                } else if (statusFilter === 'past') {
                    filteredData = filteredData.filter(command => command.appointmentEndDate);
                }
            }
            
            // Store filtered data for timeline view
            window.commandData = filteredData;
            
            // Render the appropriate view
            if (document.getElementById('toggle-view').textContent === 'Switch to Table View') {
                renderTimelineView();
            } else {
                renderTableView(filteredData);
            }
        })
        .catch(error => {
            console.error('Error filtering commands:', error);
        });
}

function viewCommandDetails(commandId) {
    fetch(`/api/command/${commandId}`)
        .then(response => response.json())
        .then(command => {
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
                        ${command.rank} ${command.name}
                    </h2>
                    <div style="display: flex; gap: 30px; margin-bottom: 20px;">
                        <img src="${command.passport || 'images/default-profile.jpg'}" 
                             alt="${command.name}" 
                             style="width: 200px; height: 250px; object-fit: cover; border: 2px solid gold;">
                        <div>
                            <p><strong>Army Number:</strong> ${command.armyNumber}</p>
                            <p><strong>Appointment:</strong> ${command.appointment}</p>
                            <p><strong>Period:</strong> ${new Date(command.appointmentDate).toLocaleDateString()} - 
                                ${command.appointmentEndDate ? new Date(command.appointmentEndDate).toLocaleDateString() : 'Present'}</p>
                        </div>
                    </div>
                    <div style="margin-top: 20px;">
                        <h3 style="color: gold; border-bottom: 1px solid gold; padding-bottom: 5px;">Biography</h3>
                        <p style="white-space: pre-line;">${command.biography}</p>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
        })
        .catch(error => {
            console.error('Error fetching command details:', error);
            alert('Failed to load command details');
        });
}