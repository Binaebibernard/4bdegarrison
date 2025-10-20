document.addEventListener('DOMContentLoaded', function() {
    const adminLogin = document.getElementById('admin-login');
    const personnelLogin = document.getElementById('personnel-login');
    const loginModal = document.getElementById('login-modal');
    const closeBtn = document.querySelector('.close');
    const modalTitle = document.getElementById('modal-title');
    const loginForm = document.getElementById('login-form');
    const loginButton = document.getElementById('login-button');
    
    let loginType = '';
    
    adminLogin.addEventListener('click', function() {
        loginType = 'admin';
        modalTitle.textContent = 'Admin Login';
        loginModal.style.display = 'block';
    });
    
    personnelLogin.addEventListener('click', function() {
        loginType = 'personnel';
        modalTitle.textContent = 'Personnel Login';
        loginModal.style.display = 'block';
    });
    
    closeBtn.addEventListener('click', function() {
        loginModal.style.display = 'none';
    });
    
    window.addEventListener('click', function(event) {
        if (event.target === loginModal) {
            loginModal.style.display = 'none';
        }
    });
    
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        if (loginType === 'admin') {
            if (username === 'admin' && password === '4Ekehuan') {
                window.location.href = 'admin.html';
            } else {
                alert('Invalid admin credentials');
            }
        } else {
            // Personnel login will be handled by backend
            fetch('/api/personnel/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    armyNumber: username,
                    password: password
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    localStorage.setItem('personnelToken', data.token);
                    window.location.href = 'personnel.html';
                } else {
                    alert('Invalid personnel credentials');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Login failed. Please try again.');
            });
        }
    });
});