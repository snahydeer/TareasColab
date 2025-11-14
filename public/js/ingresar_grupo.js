document.addEventListener('DOMContentLoaded', () => {
    // 🔥 CONFIGURACIÓN DE FIREBASE COMPLETA (Mantén tu configuración aquí)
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

    // Referencias del DOM
    const enterGroupForm = document.getElementById('enterGroupForm');
    const groupNameInput = document.getElementById('groupName');
    const groupPasswordInput = document.getElementById('groupPassword');
    const messageElement = document.getElementById('message');
    // ⭐ CAMBIO AQUÍ: Referencia al botón usando la nueva ID (si la has añadido)
    const submitButton = document.getElementById('joinGroupSubmitBtn') || enterGroupForm ? enterGroupForm.querySelector('button[type="submit"]') : null; 

    const showMessage = (text, isError = false) => {
        if (messageElement) {
            messageElement.style.color = isError ? 'red' : 'green';
            messageElement.textContent = text;
        }
    };

    if (submitButton) {
        // ⭐ CAMBIO CRÍTICO: Usar 'click' en lugar de 'submit' en el formulario ⭐
        submitButton.addEventListener('click', async (e) => {
            e.preventDefault(); // Mantenemos el preventDefault por seguridad.
            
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
            showMessage("Buscando grupo...", false);

            try {
                // 1. Buscar el grupo por nombre
                const snapshot = await db.ref('grupos')
                    .orderByChild('name')
                    .equalTo(name)
                    .once('value');
                
                if (!snapshot.exists()) {
                    showMessage(`Error: El grupo "${name}" no existe.`, true);
                    if (submitButton) submitButton.disabled = false;
                    return;
                }

                // Obtener ID y datos del único resultado
                const groupKeys = Object.keys(snapshot.val());
                
                const groupKey = groupKeys[0];
                const groupData = snapshot.val()[groupKey];

                // 2. Verificar la contraseña
                if (groupData.password !== password) {
                    showMessage("Contraseña incorrecta. ❌", true);
                    if (submitButton) submitButton.disabled = false;
                    return;
                }

                // 3. Registrar pertenencia y activar como grupo actual
                await db.ref(`usuarios/${user.uid}/groups/${groupKey}`).set(true);
                await db.ref(`usuarios/${user.uid}/currentGroupId`).set(groupKey);
                
                localStorage.setItem('currentGroupId', groupKey);
                
                showMessage(`Ingreso y activación exitosa en el grupo "${name}". Redirigiendo... ✅`);

                // ✅ Redirección al panel después de éxito
                window.location.href = '1rapagina.html'; 

            } catch (error) {
                // Asegurar que el botón se re-habilite ante cualquier error
                showMessage(`Error al ingresar al grupo: ${error.message}. ❌`, true);
                console.error(error);
                if (submitButton) submitButton.disabled = false;
            }
        });
    } else {
        console.error("No se encontró el botón de envío. Asegúrate de que existe en el HTML.");
    }
});