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

        //Controlador
        const db = firebase.database();         
        const auth = firebase.auth();

        const createGroupForm = document.getElementById('createGroupForm');                 
        const groupNameInput = document.getElementById('groupName');
        const groupPasswordInput = document.getElementById('groupPassword');
        const messageElement = document.getElementById('message');
        const submitButton = createGroupForm ? createGroupForm.querySelector('button[type="submit"]') : null;

        const showMessage = (text, isError = false) => {
        if (messageElement) {                                                                                                           
            messageElement.style.color = isError ? 'red' : 'green';
            messageElement.textContent = text;
        }
    };

    if (createGroupForm) {
        createGroupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const user = auth.currentUser;
            if (!user) {
                showMessage("Error: Debes iniciar sesión. ❌", true);
                return;
            }

            const name = groupNameInput.value.trim();
            const password = groupPasswordInput.value.trim();
            
            if (!name || !password) {
                showMessage("Completa todos los campos. ❌", true);
                return;
            }

            if (submitButton) submitButton.disabled = true;
            showMessage("Creando y verificando grupo...", false);

            try {
                // 1. Verificar si el nombre del grupo ya existe
                const snapshot = await db.ref('grupos')
                    .orderByChild('name')
                    .equalTo(name)
                    .once('value');
                
                if (snapshot.exists()) {
                    showMessage(`Error: El grupo "${name}" ya existe. Elige otro nombre.`, true);
                    if (submitButton) submitButton.disabled = false;
                    return;
                }

                // 2. Crear un nuevo nodo para el grupo //Modelo
                const newGroupRef = db.ref("grupos").push(); 
                const groupId = newGroupRef.key; //Extraer 

                const newGroupData = {
                    name: name,
                    password: password,
                    ownerId: user.uid,
                    createdAt: firebase.database.ServerValue.TIMESTAMP
                };

                await newGroupRef.set(newGroupData);

                // 3. Registrar la pertenencia del usuario y el grupo activo en Firebase
                await db.ref(`usuarios/${user.uid}/groups/${groupId}`).set(true);
                await db.ref(`usuarios/${user.uid}/currentGroupId`).set(groupId);
                
                // 4. Guardar el ID del grupo actual en localStorage
                localStorage.setItem('currentGroupId', groupId);
                
                showMessage(`Grupo "${name}" creado y activado con éxito. Redirigiendo... ✅`);

                setTimeout(() => {
                    window.location.href = '1rapagina.html';
                }, 1500);

            } catch (error) {
                showMessage(`Error al crear el grupo: ${error.message}. ❌`, true);
                console.error(error);
                if (submitButton) submitButton.disabled = false;
            }
        });
    }
});