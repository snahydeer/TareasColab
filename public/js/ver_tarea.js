document.addEventListener('DOMContentLoaded', () => {
    // 🔥 CONFIGURACIÓN DE FIREBASE COMPLETA
    const firebaseConfig = {
        apiKey: "AIzaSyDXtOqtf0T6ivyARhpCZJaPzsqGGeIWHpI",
        authDomain: "tareascolab.firebaseapp.com",
        databaseURL: "https://tareascolab-default-rtdb.firebaseio.com",
        projectId: "tareascolab",
        messagingSenderId: "368650856443",
        appId: "1:368650856443:web:e498d0fb3e531db29ccd5e"
    };

    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    
    const db = firebase.database();
    const auth = firebase.auth();

    // Obtener task ID y group ID de la URL
    const urlParams = new URLSearchParams(window.location.search);
    const taskId = urlParams.get('id');
    const groupId = urlParams.get('groupId') || localStorage.getItem('currentGroupId'); 

    // Referencias del DOM adaptadas a TU HTML
    const docTitle = document.getElementById('taskTitleDoc');
    const taskTitleDisplay = document.getElementById('taskTitle');
    
    // IDs que tienes en tu HTML
    const creatorEmail = document.getElementById('creatorEmail');
    const assignedEmail = document.getElementById('assignedEmail');
    const taskDescription = document.getElementById('taskDescription');
    
    const newStatusSelect = document.getElementById('newStatusSelect');
    const updateTaskForm = document.getElementById('updateTaskForm');
    const updateMessage = document.getElementById('updateMessage');
    
    const taskDetailsContainer = document.getElementById('taskDetails');

    // Función para mostrar mensajes de estado
    const showUpdateMessage = (text, isError = false) => {
        if(updateMessage){
            updateMessage.style.color = isError ? 'red' : 'green';
            updateMessage.textContent = text;
        }
    };


    // 1. Cargar detalles de la tarea en tiempo real
    function loadTaskDetails() {
        if (!taskId || !groupId) {
            if (taskTitleDisplay) taskTitleDisplay.textContent = "Error: ID de tarea o grupo no encontrado. (Revisa la URL)";
            return;
        }

        // Listener en tiempo real para la tarea
        db.ref(`tareas/${groupId}/${taskId}`).on('value', (snapshot) => {
            const task = snapshot.val();
            
            // ⭐ IMPORTANTE: Si la tarea no existe, muestra el mensaje de error.
            if (!task) {
                if (taskTitleDisplay) taskTitleDisplay.textContent = "Tarea no encontrada.";
                return;
            }

            // ⭐ 1. INYECTAR DATOS FALTANTES
            if (docTitle) docTitle.textContent = `${task.title} | TAREASCOLB`;
            if (taskTitleDisplay) taskTitleDisplay.textContent = task.title;
            
            // Estos ahora usan los valores de Firebase
            if (creatorEmail) creatorEmail.textContent = task.createdBy || 'Desconocido';
            if (assignedEmail) assignedEmail.textContent = task.assignedTo || 'No Asignado';
            if (taskDescription) taskDescription.textContent = task.description;

            // ⭐ 2. INYECTAR Y ACTUALIZAR EL ESTADO (No existía un <span> para esto)
            let statusSpan = document.getElementById('currentStatusSpan');
            if (!statusSpan && taskDetailsContainer) {
                // Creamos el elemento del estado si no existe
                statusSpan = document.createElement('span');
                statusSpan.id = 'currentStatusSpan';
                
                const statusP = document.createElement('p');
                statusP.innerHTML = `<strong>Estado Actual:</strong> `;
                statusP.appendChild(statusSpan);
                
                // Lo insertamos justo después de 'Asignado a'
                const assignedP = assignedEmail.parentElement;
                taskDetailsContainer.insertBefore(statusP, assignedP.nextElementSibling);
            }
            
            if (statusSpan) {
                statusSpan.textContent = task.status;
                // Puedes usar una clase para darle color según el estado si tienes CSS
                statusSpan.className = `status-${task.status.toLowerCase().replace(' ', '-')}`; 
            }

            // 3. Pre-seleccionar el estado actual para la modificación
            if (newStatusSelect) newStatusSelect.value = task.status;
            
        });
    }

    // 2. Manejar la actualización del estado (MISMA LÓGICA)
    if (updateTaskForm) {
        updateTaskForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (!auth.currentUser) {
                 showUpdateMessage("Error: Debes iniciar sesión para modificar tareas. ❌", true);
                 return;
            }

            const newStatus = newStatusSelect.value;
            const saveButton = updateTaskForm.querySelector('button[type="submit"]');
            if(saveButton) saveButton.disabled = true;
            
            showUpdateMessage("Actualizando estado...", false);

            try {
                await db.ref(`tareas/${groupId}/${taskId}`).update({
                    status: newStatus
                });
                
                showUpdateMessage(`Estado cambiado a '${newStatus}' con éxito. ✅`);

            } catch (error) {
                showUpdateMessage(`Error al actualizar estado: ${error.message}. ❌`, true);
                console.error(error);
            } finally {
                if(saveButton) saveButton.disabled = false;
            }
        });
    }

    // Inicialización
    auth.onAuthStateChanged(user => {
        if (user) {
            loadTaskDetails();
        } else {
            // Si no está logueado, redirigir al login
            window.location.href = '../index.html'; 
        }
    });

});