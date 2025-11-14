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

    // --- Referencias del DOM ---
    const userNameSpan = document.getElementById('userName');
    const groupNameDisplay = document.getElementById('activeGroupNameDisplay');
    const taskList = document.getElementById('taskList');
    const createTaskBtn = document.getElementById('createTaskBtn');
    const leaveGroupBtn = document.getElementById('leaveGroupBtn');
    const deleteGroupBtn = document.getElementById('deleteGroupBtn');
    
    // Contadores de las tarjetas de estado
    const counts = {
        'Pendiente': document.getElementById('countPending'),
        'En Curso': document.getElementById('countInProgress'),
        'Completada': document.getElementById('countCompleted')
    };
    
    let activeGroupId = null;
    let isGroupOwner = false;

    // --- Funciones de Utilidad ---

    /** Muestra el estado inicial si no hay grupo activo. */
    function handleNoGroup(message = "Selecciona o crea un grupo para ver las tareas.") {
        groupNameDisplay.textContent = "N/A";
        taskList.innerHTML = `<li class="task-item placeholder">${message}</li>`;
        Object.values(counts).forEach(el => el.textContent = '0');
        createTaskBtn.disabled = true;
        if (leaveGroupBtn) leaveGroupBtn.style.display = 'none';
        if (deleteGroupBtn) deleteGroupBtn.style.display = 'none';
    }

    /** 1. Carga el ID del grupo activo, su nombre y su dueño. */
    async function loadActiveGroupAndName(user) {
        // 1. Obtener la ID del grupo activo (prioridad: localStorage)
        activeGroupId = localStorage.getItem('currentGroupId');
        
        // Si no hay ID, el panel está incompleto.
        if (!activeGroupId) {
            handleNoGroup();
            return;
        }

        try {
            // 2. Obtener los datos del grupo desde Firebase
            const snapshot = await db.ref(`grupos/${activeGroupId}`).once('value');
            const groupData = snapshot.val();

            if (groupData) {
                // ÉXITO: Actualizar el encabezado y habilitar la creación de tareas
                groupNameDisplay.textContent = groupData.name;
                createTaskBtn.disabled = false;
                
                isGroupOwner = groupData.ownerId === user.uid;

                // Mostrar botones de gestión
                if (leaveGroupBtn) leaveGroupBtn.style.display = 'block';
                if (deleteGroupBtn) deleteGroupBtn.style.display = isGroupOwner ? 'block' : 'none';
                
                // 3. Iniciar la carga de tareas exclusiva de esta ID
                fetchTasks(activeGroupId);
            } else {
                handleNoGroup("Error: El grupo activo no es válido o ha sido borrado. Crea o ingresa a otro.");
                localStorage.removeItem('currentGroupId'); // Limpiar ID rota
            }
        } catch (error) {
            console.error("Error al cargar el grupo:", error);
            handleNoGroup("Error de conexión al cargar el grupo. Revisa las reglas de seguridad.");
        }
    }
    
    /** 2. Escucha y renderiza las tareas del grupo activo en tiempo real. */
    function fetchTasks(groupId) {
        // Usamos .off() primero para evitar múltiples escuchas si se llama varias veces.
        db.ref(`tareas/${groupId}`).off('value'); 
        
        // Carga las tareas de la ID específica
        db.ref(`tareas/${groupId}`).on('value', (snapshot) => {
            const tasks = snapshot.val();
            let taskCount = { 'Pendiente': 0, 'En Curso': 0, 'Completada': 0 };
            
            taskList.innerHTML = ''; // Limpiar lista
            
            if (tasks) {
                Object.keys(tasks).forEach(taskId => {
                    const task = tasks[taskId];
                    const statusKey = task.status in taskCount ? task.status : 'Pendiente'; 
                    
                    taskCount[statusKey]++;
                    
                    const taskElement = document.createElement('li');
                    
                    // ⭐⭐ LÓGICA DE CLASE PARA EL BORDE ⭐⭐
                    // 1. Poner en minúsculas (ej. 'pendiente')
                    // 2. Reemplazar espacios por guiones (ej. 'en curso' -> 'en-curso')
                    const statusClass = statusKey.toLowerCase().replace(' ', '-');
                    taskElement.className = `task-item status-${statusClass}`; 
                    // ⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐⭐
                    
                    taskElement.innerHTML = `
                        <div>
                            <h4>${task.title}</h4>
                            <p>Estado: ${task.status}</p>
                            <p>Asignado a: ${task.assignedTo || 'N/A'}</p>
                        </div>
                        <a href="ver_tarea.html?id=${taskId}&groupId=${groupId}" class="btn-sm">Ver</a>
                    `;
                    taskList.appendChild(taskElement);
                });
            } else {
                taskList.innerHTML = `<li class="task-item placeholder">No hay tareas creadas en este grupo.</li>`;
            }

            // Actualizar los contadores
            counts['Pendiente'].textContent = taskCount['Pendiente'];
            counts['En Curso'].textContent = taskCount['En Curso'];
            counts['Completada'].textContent = taskCount['Completada'];

        }, (error) => {
            console.error("Error al escuchar tareas:", error);
            taskList.innerHTML = `<li class="task-item placeholder">Error al cargar la lista de tareas.</li>`;
        });
    }

    // --- Gestión de Grupo ---

    /** Permite al usuario salir del grupo activo. */
    function leaveGroup() {
        if (!activeGroupId || !confirm("¿Estás seguro de que quieres salir del grupo?")) return;

        // Quitar la referencia del grupo activo del perfil del usuario y localStorage
        db.ref(`usuarios/${auth.currentUser.uid}/groups/${activeGroupId}`).remove()
            .then(() => db.ref(`usuarios/${auth.currentUser.uid}/currentGroupId`).remove())
            .then(() => {
                localStorage.removeItem('currentGroupId');
                alert("Has salido del grupo.");
                window.location.reload(); 
            })
            .catch(error => {
                alert("Error al salir del grupo. Revisa tu conexión.");
            });
    }

    /** Elimina el grupo si no tiene tareas pendientes (solo dueño). */
    async function deleteGroup() {
        if (!activeGroupId || !isGroupOwner) {
            alert("Solo el creador puede eliminar el grupo activo.");
            return;
        }

        // 1. Verificar el estado de las tareas
        const tasksSnapshot = await db.ref(`tareas/${activeGroupId}`).once('value');
        let canDelete = true;

        if (tasksSnapshot.exists()) {
            tasksSnapshot.forEach(taskSnapshot => {
                if (taskSnapshot.val().status !== 'Completada') {
                    canDelete = false;
                }
            });
        }

        if (!canDelete) {
            alert("No puedes eliminar el grupo. Todas las tareas deben estar en estado 'Completada'.");
            return;
        }

        if (!confirm("ADVERTENCIA: ¿Seguro que quieres eliminar este grupo y TODAS sus tareas?")) return;

        try {
            // 2. Eliminar tareas, grupo y limpiar estados
            await db.ref(`tareas/${activeGroupId}`).remove();
            await db.ref(`grupos/${activeGroupId}`).remove();
            await db.ref(`usuarios/${auth.currentUser.uid}/groups/${activeGroupId}`).remove();
            await db.ref(`usuarios/${auth.currentUser.uid}/currentGroupId`).remove();

            localStorage.removeItem('currentGroupId');

            alert("Grupo y tareas eliminadas con éxito.");
            window.location.reload();

        } catch (error) {
            alert("Error al eliminar el grupo. Revisa tus permisos.");
        }
    }


    // --- Manejadores de Eventos ---

    document.getElementById('logoutButton').addEventListener('click', () => {
        auth.signOut().then(() => {
            localStorage.removeItem('currentGroupId'); 
            window.location.href = '../index.html';
        });
    });

    if (createTaskBtn) createTaskBtn.addEventListener('click', () => window.location.href = 'crear_tarea.html');
    if (document.getElementById('createGroupBtn')) document.getElementById('createGroupBtn').addEventListener('click', () => window.location.href = 'crear_grupo.html');
    if (document.getElementById('joinGroupBtn')) document.getElementById('joinGroupBtn').addEventListener('click', () => window.location.href = 'ingresas_grupo.html');
    if (leaveGroupBtn) leaveGroupBtn.addEventListener('click', leaveGroup);
    if (deleteGroupBtn) deleteGroupBtn.addEventListener('click', deleteGroup);


    // --- Inicialización y Autenticación ---
    auth.onAuthStateChanged(user => {
        if (user) {
            userNameSpan.textContent = user.email;
            loadActiveGroupAndName(user); // Inicia la carga del panel con el grupo activo
        } else {
            window.location.href = '../index.html'; 
        }
    });

});