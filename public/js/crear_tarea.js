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
    
    const auth = firebase.auth();
    const db = firebase.database();

    // Referencias del DOM - (taskStatusSelect ELIMINADO!)
    const createTaskForm = document.getElementById('createTaskForm');
    const saveTaskBtn = document.getElementById('saveTaskBtn');
    const messageElement = document.getElementById('message');
    const taskTitleInput = document.getElementById('taskTitle');
    const taskDescriptionInput = document.getElementById('taskDescription');
    // La referencia al selector de estado fue eliminada para evitar el error 'null'.
    const taskAssignedToInput = document.getElementById('taskAssignedTo');

    let currentUser = null;
    let currentGroupId = null;

    const showMessage = (text, isError = false) => {
        if (messageElement) {
            messageElement.style.color = isError ? 'red' : 'green';
            messageElement.textContent = text;
        }
    };
    
    /**
     * Verifica el ID del grupo guardado en localStorage y deshabilita el botón si no existe.
     */
    function checkCurrentGroup() {
        currentGroupId = localStorage.getItem('currentGroupId');

        if (currentGroupId) {
            db.ref(`grupos/${currentGroupId}/name`).once('value').then(snapshot => {
                const groupName = snapshot.val();
                showMessage(`✔ Tarea lista para guardar en el grupo: ${groupName || 'ID:' + currentGroupId}.`);
                if (saveTaskBtn) saveTaskBtn.disabled = false;
            }).catch(() => {
                showMessage("✔ Tarea lista para guardar. No se pudo obtener el nombre del grupo.", false);
                if (saveTaskBtn) saveTaskBtn.disabled = false;
            });
            
        } else {
            showMessage("⚠️ No hay un grupo seleccionado. Por favor, crea o ingresa a un grupo primero desde el Panel.", true);
            if (saveTaskBtn) saveTaskBtn.disabled = true;
        }
    }

    // --- Manejador del Formulario ---
    createTaskForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!currentUser) {
            showMessage("Error: Debes iniciar sesión. ❌", true);
            return;
        }

        if (!currentGroupId) {
            showMessage("Error: No hay un grupo activo. Ingresa a un grupo primero. ❌", true);
            return;
        }

        const groupId = currentGroupId; 
        const title = taskTitleInput.value.trim();
        const description = taskDescriptionInput.value.trim();
        // ⭐ ESTADO FIJO: El estado de las tareas creadas siempre será 'Pendiente'.
        const status = 'Pendiente'; 
        const assignedTo = taskAssignedToInput.value.trim() || 'No Asignado';

        if (!title || !description) {
            showMessage("El título y la descripción son obligatorios. ❌", true);
            return;
        }

        saveTaskBtn.disabled = true;
        showMessage("Guardando tarea en el grupo activo...", false);

        const newTask = {
            title: title,
            description: description,
            status: status, // Estado fijo: 'Pendiente'
            assignedTo: assignedTo,
            createdBy: currentUser.email, 
            createdAt: firebase.database.ServerValue.TIMESTAMP
        };

        try {
            await db.ref(`tareas/${groupId}`).push(newTask); 
            
            showMessage(`Tarea "${title}" creada con éxito en el grupo. ✅`);
            createTaskForm.reset();
            
            // Redirigir al panel
            setTimeout(() => {
                window.location.href = '1rapagina.html';
            }, 1500);

        } catch (error) {
            console.error("Error al guardar tarea:", error);
            showMessage(`Error al guardar tarea: ${error.message}. ❌`, true);
            saveTaskBtn.disabled = false;
        }
    });

    // --- Inicialización ---
    auth.onAuthStateChanged(user => {
        if (user) {
            currentUser = user;
            checkCurrentGroup(); // Verifica el grupo activo al iniciar
        } else {
            window.location.href = '../index.html'; 
        }
    });
});