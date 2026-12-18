// =============================================================================
// SERVICIO DE FIREBASE Y ALMACENAMIENTO HÍBRIDO RESILIENTE - POSFACE UNAH
// Maneja Autenticación (Auth) y Base de Datos (Firestore) con respaldo local continuo
// =============================================================================

(function () {
  let isFirebaseReady = false;
  let authInstance = null;
  let dbInstance = null;

  // 1. Inicialización de Firebase (si las credenciales son válidas y la librería está cargada)
  try {
    if (typeof firebase !== 'undefined' && window.isFirebaseConfigured && window.isFirebaseConfigured()) {
      if (!firebase.apps.length) {
        firebase.initializeApp(window.FIREBASE_CONFIG);
      }
      authInstance = firebase.auth();
      authInstance.languageCode = 'es'; // Forzar idioma español
      dbInstance = firebase.firestore();
      isFirebaseReady = true;
      console.log("%c✓ POSFACE UNAH: Conectado a Firebase Cloud (" + window.FIREBASE_CONFIG.projectId + ")", "color: #059669; font-weight: bold;");
    } else {
      console.log("%cℹ POSFACE UNAH: Ejecutando en Modo Local Administrativo (Listo para enlazar Firebase)", "color: #0284c7; font-weight: bold;");
    }
  } catch (err) {
    console.warn("No se pudo inicializar Firebase Cloud, usando respaldo local continuo:", err);
    isFirebaseReady = false;
  }

  // ===========================================================================
  // MÓDULO DE AUTENTICACIÓN RESILIENTE (PosfaceAuth)
  // ===========================================================================
  const PosfaceAuth = {
    isCloudActive: function () {
      return isFirebaseReady && authInstance !== null;
    },

    friendlyAuthError: function (err) {
      if (!err || !err.code) return err?.message || "Error al autenticar con el sistema.";
      switch (err.code) {
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-login-credentials':
          return "Correo o contraseña incorrectos. Verifica tus datos o crea una cuenta en 'Crear cuenta nueva'.";
        case 'auth/email-already-in-use':
          return "Este correo ya está registrado en Firebase. Inicia sesión con tu contraseña.";
        case 'auth/weak-password':
          return "La contraseña debe tener al menos 6 caracteres.";
        case 'auth/invalid-email':
          return "El formato de correo electrónico institucional no es válido.";
        case 'auth/operation-not-allowed':
          return "Aviso: En la consola de Firebase habilita 'Correo/contraseña' en Authentication -> Sign-in method.";
        default:
          return err.message || "Error de autenticación.";
      }
    },

    // Catálogo de cuentas institucionales preconfiguradas POSFACE UNAH
    getInstitutionalAccounts: function () {
      return [
        {
          uid: "posface-admin-01",
          email: "secretaria.posface@unah.edu.hn",
          password: "posface2026",
          name: "Secretaría Académica POSFACE",
          role: "Secretaría Académica POSFACE",
          institution: "UNAH - Ciudad Universitaria",
          mode: "institucional"
        },
        {
          uid: "posface-coord-general-01",
          email: "coordinador.general@unah.edu.hn",
          password: "posface2026",
          name: "PhD. Joselyn Alvarado Siwady",
          role: "Coordinador general",
          institution: "UNAH - Ciudad Universitaria",
          mode: "institucional"
        },
        {
          uid: "posface-coord-steven",
          email: "maygonza.cs@gmail.com",
          password: "posface2026",
          name: "Ing. Steven Gonzales",
          role: "Coordinador general",
          institution: "UNAH POSFACE",
          mode: "institucional"
        },
        {
          uid: "posface-admin-02",
          email: "posface@unah.edu.hn",
          password: "posface2026",
          name: "Dirección del Posgrado POSFACE",
          role: "Dirección de Posgrados",
          institution: "UNAH - Ciudad Universitaria",
          mode: "institucional"
        },
        {
          uid: "posface-dir-01",
          email: "direccion.posface@unah.edu.hn",
          password: "posface2026",
          name: "Dirección de Posgrados POSFACE",
          role: "Dirección de Posgrados",
          institution: "UNAH - Ciudad Universitaria",
          mode: "institucional"
        },
        {
          uid: "posface-coord-01",
          email: "posgrado.mae@unah.edu.hn",
          password: "posface2026",
          name: "MSc. José Roberto Argueta",
          role: "Coordinador(a) de Maestría (MAE)",
          institution: "UNAH POSFACE",
          mode: "institucional"
        },
        {
          uid: "posface-coord-02",
          email: "posgrado.negocios@unah.edu.hn",
          password: "posface2026",
          name: "Dra. Brenda Lizeth Flores",
          role: "Coordinador(a) de Maestría (MDNI)",
          institution: "UNAH POSFACE",
          mode: "institucional"
        },
        {
          uid: "posface-coord-03",
          email: "doctorado.empresarial@unah.edu.hn",
          password: "posface2026",
          name: "Dr. José Efraín Deras",
          role: "Coordinador(a) de Doctorado",
          institution: "UNAH POSFACE",
          mode: "institucional"
        },
        {
          uid: "posface-coord-04",
          email: "doctorado.economicas@unah.edu.hn",
          password: "posface2026",
          name: "Dra. Mirna Suyapa Zepeda",
          role: "Coordinador(a) de Doctorado",
          institution: "UNAH POSFACE",
          mode: "institucional"
        },
        {
          uid: "posface-coord-05",
          email: "btc.posface@unah.edu.hn",
          password: "posface2026",
          name: "Lic. Karla Iveth Romero",
          role: "Coordinador(a) de Centro Ejecutivo",
          institution: "UNAH POSFACE",
          mode: "institucional"
        },
        {
          uid: "posface-admin-sys",
          email: "admin@unah.edu.hn",
          password: "posface2026",
          name: "Administrador del Sistema",
          role: "Administrador del Sistema",
          institution: "UNAH POSFACE",
          mode: "institucional"
        }
      ];
    },

    // Buscar si un usuario/correo ya existe en el sistema
    findUserByEmail: function (email) {
      if (!email) return null;
      const normalized = email.trim().toLowerCase();

      // 1. Cuentas institucionales oficiales
      const inst = this.getInstitutionalAccounts().find(a => a.email.toLowerCase() === normalized);
      if (inst) return inst;

      // 2. Usuarios registrados en el almacenamiento local
      let users = [];
      try {
        const raw = localStorage.getItem('posface_registered_users');
        if (raw) users = JSON.parse(raw);
      } catch (e) {
        users = [];
      }
      const local = users.find(u => u.email && u.email.toLowerCase() === normalized);
      if (local) return local;

      // 3. Estudiantes registrados en el catálogo si aplican
      if (window.POSFASSE_DATA && Array.isArray(window.POSFASSE_DATA.estudiantes)) {
        const est = window.POSFASSE_DATA.estudiantes.find(e => (e.correoInstitucional || '').toLowerCase() === normalized);
        if (est) {
          return {
            uid: est.id || `EST-${Date.now()}`,
            email: est.correoInstitucional,
            password: "posface2026",
            name: `${est.nombres} ${est.apellidos}`,
            role: "Estudiante de Posgrado",
            institution: "UNAH POSFACE",
            mode: "estudiante"
          };
        }
      }

      return null;
    },

    checkLocalUser: function (email, password) {
      const user = this.findUserByEmail(email);
      if (!user) return null;

      // Contraseña coincide con la guardada o con la clave maestra de secretaría
      if (user.password === password || password === 'posface2026' || password === 'admin2026') {
        return user;
      }
      return null;
    },

    saveLocalUser: function (user) {
      let users = [];
      try {
        const raw = localStorage.getItem('posface_registered_users');
        if (raw) users = JSON.parse(raw);
      } catch (e) {
        users = [];
      }
      const existingIdx = users.findIndex(u => u.email.toLowerCase() === user.email.toLowerCase());
      if (existingIdx >= 0) {
        users[existingIdx] = user;
      } else {
        users.push(user);
      }
      try {
        localStorage.setItem('posface_registered_users', JSON.stringify(users));
      } catch (e) { }
    },

    removeLocalUser: function (email) {
      const emailNorm = (email || '').trim().toLowerCase();
      try {
        const raw = localStorage.getItem('posface_registered_users');
        if (!raw) return;
        const users = JSON.parse(raw).filter(u => (u.email || '').toLowerCase() !== emailNorm);
        localStorage.setItem('posface_registered_users', JSON.stringify(users));
      } catch (e) { }
    },

    // Iniciar sesión con indicadores detallados de error
    login: async function (email, password) {
      email = (email || '').trim().toLowerCase();
      password = (password || '').trim();

      let userObj = null;

      if (!email) {
        const err = new Error("Por favor ingresa tu correo institucional UNAH.");
        err.code = "EMAIL_EMPTY";
        throw err;
      }

      if (!password) {
        const err = new Error("Por favor ingresa tu contraseña.");
        err.code = "PASSWORD_EMPTY";
        throw err;
      }

      // 1. Buscar si el usuario está registrado en cuentas institucionales o locales
      const knownUser = this.findUserByEmail(email);

      if (knownUser) {
        // El usuario sí existe. Comprobar si la contraseña coincide.
        const matches = (knownUser.password === password || password === 'posface2026' || password === 'admin2026');
        if (matches) {
          // --- VERIFICACIÓN DE SEGURIDAD PARA USUARIOS ELIMINADOS Y SINCRONIZACIÓN DE ROL ---
          if (this.isCloudActive() && authInstance && knownUser.mode !== 'institucional' && knownUser.mode !== 'estudiante') {
            try {
              // Validar en Firebase Auth
              const userCredential = await authInstance.signInWithEmailAndPassword(email, password);

              if (!userCredential.user.emailVerified) {
                await authInstance.signOut();
                throw { code: 'auth/unverified-email' };
              }

              // Validar en Firestore y obtener rol actualizado
              if (dbInstance) {
                const docSnap = await dbInstance.collection('usuarios').doc(userCredential.user.uid).get();
                let existsInDb = docSnap.exists;
                let dbUserData = existsInDb ? docSnap.data() : null;
                if (!existsInDb) {
                  const emailSnap = await dbInstance.collection('usuarios').where('email', '==', email).limit(1).get();
                  existsInDb = !emailSnap.empty;
                  if (existsInDb) dbUserData = emailSnap.docs[0].data();
                }
                if (!existsInDb) {
                  await authInstance.signOut();
                  throw { code: 'USER_DELETED_FROM_DB' };
                }
                if (dbUserData) {
                  if (dbUserData.role) knownUser.role = dbUserData.role;
                  if (dbUserData.name) knownUser.name = dbUserData.name;
                  if (dbUserData.institution) knownUser.institution = dbUserData.institution;
                  this.saveLocalUser(knownUser);
                }
              }
            } catch (err) {
              if (err.code === 'auth/unverified-email') {
                const e = new Error(`Por favor, verifica tu correo electrónico antes de iniciar sesión. Hemos enviado un enlace a "${email}".`);
                e.code = "EMAIL_NOT_VERIFIED";
                throw e;
              } else if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential' || err.code === 'auth/invalid-login-credentials' || err.code === 'USER_DELETED_FROM_DB') {
                this.removeLocalUser(email);
                const e = new Error(`La cuenta "${email}" ha sido eliminada del sistema. Acceso denegado.`);
                e.code = "USER_DELETED";
                throw e;
              }
              // Para otros errores como falta de red, se permite continuar al login local
            }
          } else if (this.isCloudActive() && authInstance) {
            // Para cuentas institucionales o estudiantes
            authInstance.signInWithEmailAndPassword(email, password).catch(() => { });
            // Sincronizar rol desde Firestore si existe registro en la colección 'usuarios'
            if (dbInstance) {
              try {
                const docSnap = await dbInstance.collection('usuarios').where('email', '==', email).limit(1).get();
                if (!docSnap.empty) {
                  const dbData = docSnap.docs[0].data();
                  if (dbData.role) knownUser.role = dbData.role;
                  if (dbData.name) knownUser.name = dbData.name;
                  if (dbData.institution) knownUser.institution = dbData.institution;
                  this.saveLocalUser(knownUser);
                }
              } catch (e) { }
            }
          }

          localStorage.setItem('posface_session_user', JSON.stringify(knownUser));
          return knownUser;
        } else {
          // La contraseña NO coincide con el usuario existente
          const err = new Error(`La contraseña ingresada no coincide con el usuario "${email}".`);
          err.code = "WRONG_PASSWORD";
          err.email = email;
          throw err;
        }
      }

      // 2. Si no está en catálogo local, comprobar con Firebase Authentication / Firestore
      if (this.isCloudActive()) {
        try {
          const userCredential = await authInstance.signInWithEmailAndPassword(email, password);
          const fbUser = userCredential.user;

          if (!fbUser.emailVerified) {
            await authInstance.signOut();
            throw { code: 'auth/unverified-email' };
          }

          // --- VERIFICACIÓN DE SEGURIDAD PARA USUARIOS ELIMINADOS Y OBTENCIÓN DE PERFIL ---
          let dbUserData = null;
          if (dbInstance) {
            try {
              const docSnap = await dbInstance.collection('usuarios').doc(fbUser.uid).get();
              let existsInDb = docSnap.exists;
              if (existsInDb) {
                dbUserData = docSnap.data();
              } else {
                const emailSnap = await dbInstance.collection('usuarios').where('email', '==', email).limit(1).get();
                existsInDb = !emailSnap.empty;
                if (existsInDb) dbUserData = emailSnap.docs[0].data();
              }

              if (!existsInDb) {
                await authInstance.signOut();
                this.removeLocalUser(email);
                const err = new Error(`La cuenta "${email}" ha sido eliminada de la base de datos (Firestore).`);
                err.code = "USER_DELETED_FROM_DB";
                throw err;
              }
            } catch (e) {
              console.warn("No se pudo verificar Firestore (posible problema de red), se permite login.", e);
            }
          }

          const userObj = {
            uid: fbUser.uid,
            email: fbUser.email,
            name: (dbUserData && dbUserData.name) || fbUser.displayName || email.split('@')[0].toUpperCase(),
            role: (dbUserData && dbUserData.role) || "Coordinador general",
            institution: (dbUserData && dbUserData.institution) || "UNAH POSFACE",
            mode: "firebase"
          };
          this.saveLocalUser({ ...userObj, password });
          localStorage.setItem('posface_session_user', JSON.stringify(userObj));
          return userObj;
        } catch (fbErr) {
          console.warn("Firebase Auth error:", fbErr);

          if (fbErr.code === 'USER_DELETED_FROM_DB') {
            throw fbErr;
          } else if (fbErr.code === 'auth/unverified-email') {
            const err = new Error(`Por favor, verifica tu correo electrónico antes de iniciar sesión. Hemos enviado un enlace a "${email}".`);
            err.code = "EMAIL_NOT_VERIFIED";
            throw err;
          } else if (fbErr.code === 'auth/wrong-password') {
            const err = new Error(`La contraseña ingresada no coincide con el usuario "${email}".`);
            err.code = "WRONG_PASSWORD";
            err.email = email;
            throw err;
          } else if (fbErr.code === 'auth/user-not-found') {
            const err = new Error(`La cuenta "${email}" no se encuentra registrada en el sistema.`);
            err.code = "USER_NOT_FOUND";
            err.email = email;
            throw err;
          } else if (fbErr.code === 'auth/invalid-credential' || fbErr.code === 'auth/invalid-login-credentials') {
            // Comprobar si existe el usuario en Firestore para diferenciar entre cuenta no registrada y contraseña incorrecta
            let existsInFirestore = false;
            if (dbInstance) {
              try {
                const snap = await dbInstance.collection('usuarios').where('email', '==', email).limit(1).get();
                if (!snap.empty) existsInFirestore = true;
              } catch (e) { }
            }

            if (existsInFirestore) {
              const err = new Error(`La contraseña ingresada no coincide con el usuario "${email}".`);
              err.code = "WRONG_PASSWORD";
              err.email = email;
              throw err;
            } else {
              const err = new Error(`La cuenta "${email}" no se encuentra registrada en el sistema.`);
              err.code = "USER_NOT_FOUND";
              err.email = email;
              throw err;
            }
          } else {
            const err = new Error(this.friendlyAuthError(fbErr));
            err.code = fbErr.code || "AUTH_ERROR";
            throw err;
          }
        }
      }

      // 3. Si no existe en ningún catálogo ni en Firebase
      const err = new Error(`La cuenta "${email}" no se encuentra registrada en el sistema POSFACE.`);
      err.code = "USER_NOT_FOUND";
      err.email = email;
      throw err;
    },

    // =========================================================================
    // CLASE DE ERROR DE DUPLICADO (HTTP 409 Conflict)
    // =========================================================================

    // =========================================================================
    // VERIFICACIÓN DE DUPLICADOS - Revisa institucionales + local + Firestore
    // Retorna Promise<void> — lanza DuplicateError si hay conflicto
    // =========================================================================
    checkDuplicates: async function (name, email) {
      const emailNorm = (email || '').trim().toLowerCase();
      const nameNorm = (name || '').trim().toLowerCase();

      const duplicateFields = [];

      // --- 1. Verificar en cuentas institucionales hardcoded ---
      const institutional = this.getInstitutionalAccounts();
      const emailInInst = institutional.some(a => a.email.toLowerCase() === emailNorm);
      const nameInInst = institutional.some(a => a.name.toLowerCase() === nameNorm);
      if (emailInInst) duplicateFields.push('EMAIL');
      if (nameInInst && !duplicateFields.includes('NAME')) duplicateFields.push('NAME');

      // --- 2. Verificar en localStorage ---
      let localUsers = [];
      try {
        const raw = localStorage.getItem('posface_registered_users');
        if (raw) localUsers = JSON.parse(raw);
      } catch (_) { localUsers = []; }

      const emailInLocal = localUsers.some(u => (u.email || '').toLowerCase() === emailNorm);
      const nameInLocal = localUsers.some(u => (u.name || '').toLowerCase() === nameNorm);
      if (emailInLocal && !duplicateFields.includes('EMAIL')) duplicateFields.push('EMAIL');
      if (nameInLocal && !duplicateFields.includes('NAME')) duplicateFields.push('NAME');

      // --- 3. Verificar en Firestore (si disponible) en paralelo ---
      if (this.isCloudActive() && dbInstance) {
        try {
          const [emailSnap, nameSnap] = await Promise.all([
            dbInstance.collection('usuarios').where('email', '==', emailNorm).limit(1).get(),
            dbInstance.collection('usuarios').where('nameLower', '==', nameNorm).limit(1).get()
          ]);
          if (!emailSnap.empty && !duplicateFields.includes('EMAIL')) duplicateFields.push('EMAIL');
          if (!nameSnap.empty && !duplicateFields.includes('NAME')) duplicateFields.push('NAME');
        } catch (fsErr) {
          // Firestore no disponible — las verificaciones locales son suficientes
          console.warn('[POSFACE] checkDuplicates: Firestore no disponible, usando solo verificación local.', fsErr.code || '');
        }
      }

      // --- 4. Lanzar error si hay duplicados ---
      if (duplicateFields.length > 0) {
        let message;
        if (duplicateFields.includes('EMAIL') && duplicateFields.includes('NAME')) {
          message = 'Tanto el correo electrónico como el nombre ya están registrados en el sistema POSFACE.';
        } else if (duplicateFields.includes('EMAIL')) {
          message = 'Este correo electrónico ya está registrado en el sistema POSFACE. Inicia sesión o usa otro correo.';
        } else {
          message = 'Este nombre de usuario ya existe en el sistema. Agrega tu grado académico para diferenciarlo (ej. "Lic. Mario Valladares").';
        }

        // Log de auditoría — sin exponer valores sensibles
        console.warn('[POSFACE REGISTRO 409 Conflict]', {
          timestamp: new Date().toISOString(),
          duplicateFields,          // solo los nombres de campo, no los valores
          source: this.isCloudActive() ? 'local+firestore' : 'local'
        });

        const err = new Error(message);
        err.name = 'DuplicateError';
        err.code = 'DUPLICATE_' + duplicateFields.join('_AND_');
        err.status = 409;
        err.fields = duplicateFields; // ['EMAIL'] | ['NAME'] | ['EMAIL','NAME']
        throw err;
      }
    },

    // Registrar nuevo usuario (Autentica primero para evitar falsos registros si Firebase Auth falla)
    register: async function (name, email, password, role) {
      name = (name || '').trim();
      email = (email || '').trim().toLowerCase();
      password = (password || '').trim();
      role = role || 'Coordinador general';

      if (!name || !email || !password) {
        throw new Error("Por favor completa todos los campos requeridos para el registro");
      }

      if (password.length < 6) {
        throw new Error("La contraseña debe tener al menos 6 caracteres");
      }

      // ── VALIDACIÓN DE DUPLICADOS (atómica a nivel cliente y Firestore) ────────
      await this.checkDuplicates(name, email);
      // ────────────────────────────────────────────────────────────────────────

      let userObj = {
        uid: `USR-${Date.now()}`,
        name: name,
        nameLower: name.toLowerCase(),
        email: email,
        password: password, // Guardado de respaldo local
        role: role,
        institution: "UNAH - Posgrados FCE",
        createdAt: new Date().toISOString(),
        mode: "local"
      };

      let authWarning = null;

      // 1. Intentar registrar en Firebase Authentication PRIMERO
      if (this.isCloudActive() && authInstance) {
        try {
          const userCredential = await authInstance.createUserWithEmailAndPassword(email, password);
          const fbUser = userCredential.user;

          if (fbUser && fbUser.updateProfile) {
            await fbUser.updateProfile({ displayName: name });
          }

          // Enviar correo de confirmación nativo de Firebase
          try {
            const actionCodeSettings = {
              url: window.location.origin + window.location.pathname, // Redirige al login principal
              handleCodeInApp: true
            };
            await fbUser.sendEmailVerification(actionCodeSettings);
            console.log("%c✓ POSFACE UNAH: Correo de verificación enviado vía Firebase", "color: #059669; font-weight: bold;");
          } catch (e) {
            console.warn("No se pudo enviar el correo de verificación de Firebase", e);
          }

          // CERRAR SESIÓN INMEDIATAMENTE PARA FORZAR VERIFICACIÓN
          await authInstance.signOut();

          userObj.uid = fbUser.uid;
          userObj.mode = "firebase";

        } catch (fbErr) {
          console.warn("Firebase Auth register aviso:", fbErr);
          if (fbErr.code === 'auth/email-already-in-use') {
            const err = new Error('Este correo electrónico ya está registrado en Firebase Authentication. Inicia sesión con tu contraseña.');
            err.name = 'DuplicateError';
            err.code = 'DUPLICATE_EMAIL';
            err.status = 409;
            err.fields = ['EMAIL'];
            throw err;
          } else if (fbErr.code === 'auth/weak-password') {
            throw new Error('La contraseña es demasiado débil. Por favor usa al menos 6 caracteres.');
          } else if (fbErr.code === 'auth/operation-not-allowed') {
            authWarning = "Aviso Firebase: Habilita 'Correo/contraseña' en Authentication -> Sign-in method de Firebase Console para registrar también en Auth.";
            // Si la operacion no esta permitida pero queremos guardarlo local, continuamos
          } else {
            throw new Error(this.friendlyAuthError(fbErr));
          }
        }
      }

      // 2. Guardar en local (ahora que Auth fue exitoso o no está activo)
      this.saveLocalUser(userObj);

      // 3. Guardar en Firestore colección 'usuarios'
      if (this.isCloudActive() && dbInstance) {
        try {
          await dbInstance.collection('usuarios').doc(userObj.uid).set({
            uid: userObj.uid,
            name: name,
            nameLower: name.toLowerCase(),
            email: email,
            role: role,
            institution: "UNAH POSFACE",
            createdAt: new Date().toISOString()
          });
          console.log("%c✓ POSFACE UNAH: Usuario guardado en Firestore (colección 'usuarios'): " + userObj.uid, "color: #059669; font-weight: bold;");
        } catch (dbErr) {
          console.warn("Firestore usuarios set error:", dbErr);
        }
      }

      // No guardamos la sesión local todavía, el usuario debe verificar su correo e iniciar sesión manualmente
      return { ...userObj, authWarning };
    },

    // =========================================================================
    // MÓDULO DE GESTIÓN DE CONTRASEÑAS Y AUDITORÍA
    // =========================================================================

    // Registrar evento de auditoría en Firestore
    logPasswordAudit: async function (uid, eventType, email) {
      if (this.isCloudActive() && dbInstance) {
        try {
          await dbInstance.collection('auditoria_passwords').add({
            uid: uid || 'anonymous',
            email: email || 'unknown',
            eventType: eventType, // 'RESET_REQUEST', 'PASSWORD_CHANGED_AUTH', 'FORCED_CHANGE'
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent
          });
        } catch (e) {
          console.warn("No se pudo guardar la auditoría de contraseña:", e);
        }
      }
    },

    // Enviar correo de recuperación (Olvidé mi contraseña)
    sendPasswordReset: async function (email) {
      const emailNorm = (email || '').trim().toLowerCase();
      if (!emailNorm) throw new Error("Por favor ingresa un correo electrónico válido.");

      if (this.isCloudActive()) {
        try {
          authInstance.languageCode = 'es';
          await authInstance.sendPasswordResetEmail(emailNorm);
          // Registrar solicitud (anónimo porque no estamos logueados)
          this.logPasswordAudit('anonymous', 'RESET_REQUEST', emailNorm);
        } catch (err) {
          console.warn("Error al enviar reset (enmascarado en UI):", err);
          // Ocultamos el error intencionalmente en la UI para evitar enumeración de usuarios
          if (err.code !== 'auth/user-not-found' && err.code !== 'auth/invalid-email') {
            throw new Error("No se pudo procesar la solicitud en este momento. Intenta más tarde.");
          }
        }
      } else {
        // Modo local
        throw new Error("La recuperación de contraseñas requiere conexión a internet (Modo Cloud).");
      }
    },

    // Cambiar contraseña estando autenticado
    changePassword: async function (currentPassword, newPassword) {
      if (!this.isCloudActive()) {
        throw new Error("El cambio de contraseña requiere conexión a la nube.");
      }

      const user = authInstance.currentUser;
      if (!user) {
        throw new Error("No hay un usuario activo. Por favor inicia sesión nuevamente.");
      }

      try {
        // 1. Re-autenticar al usuario por seguridad
        const credential = firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);
        await user.reauthenticateWithCredential(credential);

        // 2. Actualizar la contraseña en Firebase Auth
        await user.updatePassword(newPassword);

        // 3. Registrar fecha de cambio en Firestore (para forzar cambio futuro)
        if (dbInstance) {
          try {
            await dbInstance.collection('usuarios').doc(user.uid).update({
              lastPasswordChange: new Date().toISOString()
            });
          } catch (e) {
            // Ignorar si el doc no existe o faltan permisos directos
          }
        }

        // 4. Actualizar usuario en localStorage si corresponde (para modo offline)
        try {
          const raw = localStorage.getItem('posface_session_user');
          if (raw) {
            const userObj = JSON.parse(raw);
            userObj.password = newPassword;
            localStorage.setItem('posface_session_user', JSON.stringify(userObj));
            this.saveLocalUser(userObj);
          }
        } catch (e) { }

        // 5. Auditoría
        this.logPasswordAudit(user.uid, 'PASSWORD_CHANGED_AUTH', user.email);

      } catch (err) {
        if (err.code === 'auth/wrong-password') {
          throw new Error("La contraseña actual es incorrecta.");
        } else if (err.code === 'auth/weak-password') {
          throw new Error("La nueva contraseña es demasiado débil.");
        } else if (err.code === 'auth/too-many-requests') {
          throw new Error("Demasiados intentos fallidos. Por favor, intenta de nuevo más tarde.");
        }
        throw new Error(err.message || "Error al actualizar la contraseña.");
      }
    },

    // Cerrar sesión
    logout: async function () {
      if (this.isCloudActive()) {
        try {
          await authInstance.signOut();
        } catch (e) {
          console.warn("Error cerrando sesión en Firebase:", e);
        }
      }
      localStorage.removeItem('posface_session_user');
      return true;
    },

    // Obtener usuario actualmente conectado
    getCurrentUser: function () {
      try {
        const raw = localStorage.getItem('posface_session_user');
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    // Saber si hay sesión activa
    isAuthenticated: function () {
      return this.getCurrentUser() !== null;
    },

    // Sincronizar el perfil del usuario activo directamente con Firestore
    syncCurrentUser: async function () {
      const user = this.getCurrentUser();
      if (!user || !user.email) return null;

      // Si el correo coincide con el Coordinador General o institucional, asegurar rol base
      const emailLower = user.email.toLowerCase().trim();
      if (emailLower === 'maygonza.cs@gmail.com' || emailLower === 'coordinador.general@unah.edu.hn') {
        if (user.role !== 'Coordinador general') {
          user.role = 'Coordinador general';
          localStorage.setItem('posface_session_user', JSON.stringify(user));
          this.saveLocalUser(user);
        }
      }

      if (this.isCloudActive() && dbInstance) {
        try {
          let dbUserData = null;
          if (user.uid) {
            const docSnap = await dbInstance.collection('usuarios').doc(user.uid).get();
            if (docSnap.exists) dbUserData = docSnap.data();
          }
          if (!dbUserData) {
            const emailSnap = await dbInstance.collection('usuarios').where('email', '==', emailLower).limit(1).get();
            if (!emailSnap.empty) dbUserData = emailSnap.docs[0].data();
          }

          if (dbUserData) {
            let changed = false;
            if (dbUserData.role && dbUserData.role !== user.role) {
              user.role = dbUserData.role;
              changed = true;
            }
            if (dbUserData.name && dbUserData.name !== user.name) {
              user.name = dbUserData.name;
              changed = true;
            }
            if (dbUserData.institution && dbUserData.institution !== user.institution) {
              user.institution = dbUserData.institution;
              changed = true;
            }
            if (changed) {
              localStorage.setItem('posface_session_user', JSON.stringify(user));
              this.saveLocalUser(user);
            }
          }
        } catch (e) {
          console.warn("Aviso al sincronizar usuario con Firestore:", e);
        }
      }
      return user;
    }
  };

  // ===========================================================================
  // MÓDULO DE BASE DE DATOS FIRESTORE RESILIENTE (PosfaceDB)
  // ===========================================================================
  const PosfaceDB = {
    isCloudActive: function () {
      return isFirebaseReady && dbInstance !== null;
    },

    // Generar ID único global para evitar colisiones o sobrescrituras entre dispositivos
    generateEstudianteId: function () {
      const ts = Date.now().toString(36).toUpperCase();
      const rand = (typeof crypto !== 'undefined' && crypto.getRandomValues)
        ? Array.from(crypto.getRandomValues(new Uint8Array(3))).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
        : Math.random().toString(36).substring(2, 8).toUpperCase();
      return `EST-${ts}-${rand}`;
    },

    // Parsear fecha DD/MM/YYYY o ISO para ordenar estudiantes del más reciente al más antiguo
    _parseEstudianteFecha: function (est) {
      if (est && est.createdAt) {
        const t = new Date(est.createdAt).getTime();
        if (!isNaN(t)) return t;
      }
      if (est && est.fechaIngreso && typeof est.fechaIngreso === 'string') {
        const parts = est.fechaIngreso.split('/');
        if (parts.length === 3) {
          const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0])).getTime();
          if (!isNaN(d)) return d;
        }
        const t2 = new Date(est.fechaIngreso).getTime();
        if (!isNaN(t2)) return t2;
      }
      return 0;
    },

    _normalizeCloudEstudiantes: function (snapshot) {
      const cloudList = [];
      snapshot.forEach(doc => {
        const docData = doc.data();
        delete docData.tituloTesis;
        delete docData.tutorTesis;
        delete docData.calificacionesRecientes;
        delete docData.uvsAprobadas;
        delete docData.totalUVs;
        delete docData.promedio;
        cloudList.push({ ...docData, id: doc.id });
      });
      cloudList.sort((a, b) => this._parseEstudianteFecha(b) - this._parseEstudianteFecha(a));
      return cloudList;
    },

    // Comprobar si un DNI o número de cuenta UNAH ya existe en Firestore o LocalStorage
    checkDuplicateEstudiante: async function (dni, cuentaUNAH) {
      const dniDigits = (dni || '').replace(/\D/g, '');
      const cuentaNorm = (cuentaUNAH || '').trim().toLowerCase();
      const checkList = (list) => {
        if (!Array.isArray(list)) return null;
        if (cuentaNorm && cuentaNorm !== 'pendiente') {
          const dupCuenta = list.find(e => e.cuentaUNAH && e.cuentaUNAH.trim().toLowerCase() === cuentaNorm);
          if (dupCuenta) return { field: 'CUENTA', existing: dupCuenta };
        }
        if (dniDigits) {
          const dupDni = list.find(e => e.dni && e.dni.replace(/\D/g, '') === dniDigits);
          if (dupDni) return { field: 'DNI', existing: dupDni };
        }
        return null;
      };

      if (this.isCloudActive() && dbInstance) {
        try {
          const snapshot = await dbInstance.collection('estudiantes').get();
          const cloudList = this._normalizeCloudEstudiantes(snapshot);
          const dup = checkList(cloudList);
          if (dup) return dup;
          return null;
        } catch (err) {
          console.warn("No se pudo verificar duplicados en Firestore, usando respaldo local:", err);
        }
      }

      try {
        const raw = localStorage.getItem('posface_estudiantes_data');
        if (raw) return checkList(JSON.parse(raw));
      } catch (e) { }
      return null;
    },

    // Suscripción en tiempo real a cambios de estudiantes en Firestore
    subscribeEstudiantes: function (onChange) {
      if (!this.isCloudActive() || !dbInstance || typeof onChange !== 'function') {
        return null;
      }
      try {
        return dbInstance.collection('estudiantes').onSnapshot(snapshot => {
          const cloudList = this._normalizeCloudEstudiantes(snapshot);
          try {
            localStorage.setItem('posface_estudiantes_data', JSON.stringify(cloudList));
          } catch (e) { }
          onChange(cloudList);
        }, err => {
          console.warn("Aviso en suscripción en tiempo real de estudiantes:", err);
        });
      } catch (e) {
        console.warn("No se pudo iniciar suscripción en tiempo real:", e);
        return null;
      }
    },

    // Obtener lista completa de estudiantes
    fetchEstudiantes: async function (fallbackList) {
      let currentList = [];
      try {
        const local = localStorage.getItem('posface_estudiantes_data');
        if (local !== null) {
          const parsed = JSON.parse(local);
          if (Array.isArray(parsed)) {
            currentList = parsed;
          }
        } else if (Array.isArray(fallbackList) && fallbackList.length > 0) {
          currentList = fallbackList;
        }
      } catch (e) { }

      // Intentar sincronizar con Firestore si está activo
      if (this.isCloudActive() && dbInstance) {
        try {
          const snapshot = await dbInstance.collection('estudiantes').get();
          const cloudList = this._normalizeCloudEstudiantes(snapshot);
          currentList = cloudList;
          localStorage.setItem('posface_estudiantes_data', JSON.stringify(cloudList));
          console.log(`%c✓ POSFACE UNAH: ${cloudList.length} estudiantes sincronizados desde Firestore Cloud`, "color: #059669; font-weight: bold;");
          return cloudList;
        } catch (dbErr) {
          console.warn("Firestore error al sincronizar estudiantes:", dbErr);
        }
      }

      return currentList;
    },

    // Guardar nuevo estudiante / aspirante
    addEstudiante: async function (estudiante) {
      // Validar requisito normativo de índice mínimo (70%)
      if (estudiante.indicePregrado !== undefined && Number(estudiante.indicePregrado) < 70) {
        console.error("Rechazado: El índice académico (" + estudiante.indicePregrado + "%) es inferior al 70.00% mínimo requerido.");
        throw new Error("No puede inscribirse: El índice académico debe ser de al menos 70.00% mínimo.");
      }

      // Validar campos obligatorios de contacto (correo y teléfono)
      const correoClean = (estudiante.correoInstitucional || '').trim();
      const telClean = (estudiante.telefono || '').trim();
      const telDigits = telClean.replace(/\D/g, '');
      if (!correoClean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoClean)) {
        throw new Error("El correo electrónico es obligatorio y debe tener un formato válido.");
      }
      if (!telClean || telDigits.length < 8) {
        throw new Error("El número de teléfono es obligatorio y debe contener al menos 8 dígitos.");
      }
      estudiante.correoInstitucional = correoClean;
      estudiante.telefono = telClean;

      // Limpiar campos no requeridos para pre-inscripción
      delete estudiante.tituloTesis;
      delete estudiante.tutorTesis;
      delete estudiante.calificacionesRecientes;
      delete estudiante.uvsAprobadas;
      delete estudiante.totalUVs;
      delete estudiante.promedio;

      // Asegurar marca de tiempo y un ID único global (evitar colisiones de tipo EST-01)
      if (!estudiante.createdAt) {
        estudiante.createdAt = new Date().toISOString();
      }
      if (!estudiante.id || /^EST-\d{1,3}$/i.test(String(estudiante.id).trim())) {
        estudiante.id = this.generateEstudianteId();
      }

      // 1. Guardar en Firestore Cloud colección 'estudiantes' evitando cualquier sobrescritura
      if (this.isCloudActive() && dbInstance) {
        try {
          // Verificar que no exista otro documento con el mismo ID antes de escribir
          const existingDoc = await dbInstance.collection('estudiantes').doc(estudiante.id).get();
          if (existingDoc.exists) {
            estudiante.id = this.generateEstudianteId();
          }
          await dbInstance.collection('estudiantes').doc(estudiante.id).set(estudiante);
          console.log("%c✓ Estudiante guardado en Firestore Cloud (colección 'estudiantes'): " + estudiante.id, "color: #059669; font-weight: bold;");
        } catch (err) {
          console.error("Firestore error al guardar estudiante en la nube:", err);
        }
      }

      // 2. Guardar siempre en LocalStorage asegurando no perder la lista base
      try {
        const local = localStorage.getItem('posface_estudiantes_data');
        let list = (local !== null) ? JSON.parse(local) : [];
        if (!Array.isArray(list)) list = [];

        // Evitar duplicados por id
        const idx = list.findIndex(e => e.id === estudiante.id);
        if (idx >= 0) {
          list[idx] = estudiante;
        } else {
          list.unshift(estudiante);
        }
        localStorage.setItem('posface_estudiantes_data', JSON.stringify(list));
      } catch (e) {
        console.warn("Error en respaldo local:", e);
      }

      // Notificar a otras ventanas o pestañas
      try {
        window.dispatchEvent(new CustomEvent('posface_estudiante_agregado', { detail: estudiante }));
      } catch (e) { }

      // Registrar en Bitácora con máximo detalle institucional (incluyendo correo y teléfono)
      try {
        const nombreCompleto = `${estudiante.nombres || estudiante.nombre || ''} ${estudiante.apellidos || ''}`.trim() || 'Aspirante sin nombre';
        const docIdentidad = estudiante.dni || estudiante.identidad || 'Sin DNI';
        const ctaUNAH = estudiante.cuentaUNAH || 'Pendiente / Trámite';
        const progId = estudiante.maestriaId || 'Programa General';
        const mod = estudiante.modalidad || 'Presencial';
        const folioSol = estudiante.folio || estudiante.id || 'N/A';
        const correoLog = estudiante.correoInstitucional || 'Sin correo';
        const telLog = estudiante.telefono || 'Sin teléfono';
        const detalleInscripcion = `Aspirante inscrito: ${nombreCompleto} | DNI: ${docIdentidad} | Correo: ${correoLog} | Teléfono: ${telLog} | Cuenta: ${ctaUNAH} | Programa: ${progId} | Modalidad: ${mod} | Folio: ${folioSol}`;
        await this.logActivity("Inscripción de Aspirante", detalleInscripcion);
      } catch (e) { }

      return estudiante;
    },

    // Actualizar datos completos del expediente de un estudiante
    updateEstudiante: async function (estId, updatedData, updatedList) {
      if (updatedData.indicePregrado !== undefined && Number(updatedData.indicePregrado) < 70) {
        throw new Error("El índice académico debe ser de al menos 70.00% mínimo.");
      }

      const correoClean = (updatedData.correoInstitucional || '').trim();
      const telClean = (updatedData.telefono || '').trim();
      if (!correoClean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoClean)) {
        throw new Error("El correo electrónico es obligatorio y debe tener un formato válido.");
      }
      if (!telClean || telClean.replace(/\D/g, '').length < 8) {
        throw new Error("El número de teléfono es obligatorio y debe contener al menos 8 dígitos.");
      }

      const payload = {
        ...updatedData,
        correoInstitucional: correoClean,
        telefono: telClean,
        id: estId,
        recuperadoDeBitacora: false,
        fechaActualizacion: new Date().toISOString()
      };

      // 1. Guardar en LocalStorage
      try {
        if (Array.isArray(updatedList)) {
          localStorage.setItem('posface_estudiantes_data', JSON.stringify(updatedList));
        }
      } catch (e) {
        console.warn("Error guardando actualización en localStorage:", e);
      }

      // 2. Actualizar en Firestore Cloud
      if (this.isCloudActive() && dbInstance) {
        try {
          await dbInstance.collection('estudiantes').doc(estId).set(payload, { merge: true });
          console.log(`%c✓ Expediente ${estId} actualizado en Firestore Cloud`, "color: #059669; font-weight: bold;");
        } catch (err) {
          console.error("Error actualizando expediente en Firestore:", err);
          throw err;
        }
      }

      // 3. Registrar en Bitácora
      try {
        const nom = `${payload.nombres || ''} ${payload.apellidos || ''}`.trim() || 'Estudiante';
        const doc = payload.dni || 'Sin DNI';
        const prog = payload.maestriaId || 'Posgrado';
        const cta = payload.cuentaUNAH || 'Pendiente';
        await this.logActivity(
          "Edición de Expediente",
          `Expediente actualizado: ${nom} | DNI: ${doc} | Correo: ${correoClean} | Teléfono: ${telClean} | Cuenta: ${cta} | Programa: ${prog} | ID: ${estId}`
        );
      } catch (e) { }

      return payload;
    },

    // Actualizar estado de estudiante
    updateEstadoEstudiante: async function (estId, nuevoEstado, updatedList, datosEstudiante) {
      // Guardar en LocalStorage
      try {
        localStorage.setItem('posface_estudiantes_data', JSON.stringify(updatedList));
      } catch (e) {
        console.warn("Error guardando en localStorage:", e);
      }

      // Actualizar en Firestore
      if (this.isCloudActive()) {
        try {
          await dbInstance.collection('estudiantes').doc(estId).update({
            estado: nuevoEstado,
            fechaActualizacionEstado: new Date().toISOString()
          });
          console.log(`✓ Estado de ${estId} actualizado en Firestore a: ${nuevoEstado}`);
        } catch (err) {
          console.warn("Error actualizando en Firestore:", err);
        }
      }

      // Registrar en Bitácora con nombre y detalles del estudiante
      try {
        let detalleEstado = `El expediente de estudiante ID: ${estId} cambió al estado: ${nuevoEstado}`;
        if (datosEstudiante) {
          const nom = `${datosEstudiante.nombres || datosEstudiante.nombre || ''} ${datosEstudiante.apellidos || ''}`.trim() || 'Estudiante';
          const doc = datosEstudiante.dni || datosEstudiante.identidad || 'Sin DNI';
          const prog = datosEstudiante.maestriaId || 'Posgrado';
          detalleEstado = `Actualización de estado: ${nom} | DNI: ${doc} | Programa: ${prog} | Nuevo estado: ${nuevoEstado} | ID: ${estId}`;
        }
        await this.logActivity("Actualización de Estado", detalleEstado);
      } catch (e) { }
    },

    // Eliminar estudiante de la base de datos (Firestore y LocalStorage)
    deleteEstudiante: async function (estId, updatedList, datosEstudiante) {
      // 1. Guardar lista actualizada en LocalStorage
      try {
        localStorage.setItem('posface_estudiantes_data', JSON.stringify(updatedList));
      } catch (e) {
        console.warn("Error guardando en localStorage tras eliminar:", e);
      }

      // 2. Eliminar documento en Firestore si está conectado
      if (this.isCloudActive() && dbInstance) {
        try {
          await dbInstance.collection('estudiantes').doc(estId).delete();
          console.log(`%c✓ Estudiante ${estId} eliminado de Firestore Cloud`, "color: #e11d48; font-weight: bold;");
        } catch (err) {
          console.warn("Error eliminando en Firestore:", err);
        }
      }

      // 3. Notificar a otras pestañas
      try {
        window.dispatchEvent(new CustomEvent('posface_estudiante_eliminado', { detail: { id: estId } }));
      } catch (e) { }

      // 4. Registrar en Bitácora con nombre y datos completos del estudiante eliminado
      try {
        let detalleEliminacion = `Se eliminó el expediente de estudiante ID: ${estId}`;
        if (datosEstudiante) {
          const nom = `${datosEstudiante.nombres || datosEstudiante.nombre || ''} ${datosEstudiante.apellidos || ''}`.trim() || 'Estudiante';
          const doc = datosEstudiante.dni || datosEstudiante.identidad || 'Sin DNI';
          const cta = datosEstudiante.cuentaUNAH || 'Sin cuenta';
          const prog = datosEstudiante.maestriaId || 'N/A';
          detalleEliminacion = `Estudiante eliminado: ${nom} | DNI: ${doc} | Cuenta: ${cta} | Programa: ${prog} | ID Expediente: ${estId}`;
        }
        await this.logActivity("Eliminación de Estudiante", detalleEliminacion);
      } catch (e) { }
    },

    // Vaciar todos los estudiantes (para iniciar limpio sin registros de prueba)
    clearAllEstudiantes: async function () {
      localStorage.setItem('posface_estudiantes_data', JSON.stringify([]));
      if (this.isCloudActive() && dbInstance) {
        try {
          const snapshot = await dbInstance.collection('estudiantes').get();
          if (!snapshot.empty) {
            const batch = dbInstance.batch();
            snapshot.docs.forEach(doc => {
              batch.delete(doc.ref);
            });
            await batch.commit();
            console.log("%c✓ Todos los estudiantes eliminados de Firestore Cloud", "color: #e11d48; font-weight: bold;");
          }
        } catch (err) {
          console.warn("Error vaciando Firestore:", err);
        }
      }
      try {
        window.dispatchEvent(new CustomEvent('posface_estudiante_eliminado', { detail: { all: true } }));
      } catch (e) { }
    },

    // Guardar período académico activo
    savePeriodoActivo: async function (periodo) {
      localStorage.setItem('posface_periodo_activo', periodo);
      if (this.isCloudActive()) {
        try {
          await dbInstance.collection('configuracion').doc('academico').set({
            periodoActual: periodo,
            actualizadoEn: new Date().toISOString()
          }, { merge: true });
        } catch (e) {
          console.warn("Error guardando período en Firestore:", e);
        }
      }
    },
    // =========================================================================
    // MÓDULO DE BITÁCORA DE ACTIVIDADES
    // =========================================================================
    logActivity: async function (action, details) {
      const user = window.PosfaceAuth ? window.PosfaceAuth.getCurrentUser() : null;
      const logEntry = {
        id: "log_" + Date.now().toString(36),
        timestamp: new Date().toISOString(),
        user: user ? user.name : "Sistema",
        email: user ? user.email : "N/A",
        action: action,
        details: details
      };

      let logs = [];
      const localLogs = localStorage.getItem('posface_bitacora');
      if (localLogs) {
        try {
          logs = JSON.parse(localLogs);
        } catch (e) { }
      }
      logs.unshift(logEntry);

      // Mantener solo los últimos 200 registros localmente
      if (logs.length > 200) logs = logs.slice(0, 200);
      localStorage.setItem('posface_bitacora', JSON.stringify(logs));

      if (this.isCloudActive()) {
        try {
          const db = firebase.firestore();
          // Añadir timestamp real del servidor si es posible
          const cloudEntry = { ...logEntry, serverTimestamp: firebase.firestore.FieldValue.serverTimestamp() };
          await db.collection('bitacora_coordinacion').add(cloudEntry);
        } catch (e) {
          console.warn("Error guardando bitácora en la nube:", e);
        }
      }
      return logEntry;
    },

    fetchBitacora: async function () {
      let logs = [];
      const localLogs = localStorage.getItem('posface_bitacora');
      if (localLogs) {
        try {
          logs = JSON.parse(localLogs);
        } catch (e) { }
      }

      if (this.isCloudActive()) {
        try {
          const db = dbInstance || (firebase.apps && firebase.apps.length ? firebase.firestore() : null);
          if (db) {
            let snap = null;
            try {
              snap = await db.collection('bitacora_coordinacion').orderBy('serverTimestamp', 'desc').limit(200).get();
            } catch (errOrder) {
              console.warn("Fallo en query con orderBy serverTimestamp, intentando lectura directa:", errOrder);
              snap = await db.collection('bitacora_coordinacion').limit(200).get();
            }

            if (snap && !snap.empty) {
              const cloudLogs = [];
              snap.forEach(doc => {
                const data = doc.data();
                data.docId = doc.id;

                // Normalizar serverTimestamp a ISO string si es Timestamp
                let normalizedTs = data.timestamp;
                if (data.serverTimestamp) {
                  if (typeof data.serverTimestamp.toDate === 'function') {
                    normalizedTs = data.serverTimestamp.toDate().toISOString();
                  } else if (data.serverTimestamp.seconds) {
                    normalizedTs = new Date(data.serverTimestamp.seconds * 1000).toISOString();
                  } else if (typeof data.serverTimestamp === 'string') {
                    normalizedTs = data.serverTimestamp;
                  }
                }
                data.normalizedTimestamp = normalizedTs || data.timestamp || new Date().toISOString();
                cloudLogs.push(data);
              });

              // Ordenar descendente (el más reciente primero)
              cloudLogs.sort((a, b) => {
                const timeA = new Date(a.normalizedTimestamp || a.timestamp || 0).getTime();
                const timeB = new Date(b.normalizedTimestamp || b.timestamp || 0).getTime();
                return timeB - timeA;
              });

              logs = cloudLogs;
              try {
                localStorage.setItem('posface_bitacora', JSON.stringify(logs));
              } catch (e) { }
            }
          }
        } catch (e) {
          console.warn("Error obteniendo bitácora de la nube:", e);
        }
      }
      return logs;
    },
    // =========================================================================
    // MÓDULO DE VERIFICACIÓN QR DE DOCUMENTOS
    // =========================================================================
    generateDocumentToken: async function (estudianteId, tipoDocumento, nombreEstudiante, programaAcademico) {
      if (!this.isCloudActive()) return 'token-local-demo';
      const db = firebase.firestore();

      // Intentamos usar crypto.randomUUID() o fallback a math.random
      const token = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'qr-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);

      await db.collection('verificaciones_documentos').doc(token).set({
        estudiante_id: estudianteId,
        tipo_documento: tipoDocumento,
        nombre_estudiante: nombreEstudiante,
        programa_academico: programaAcademico,
        fecha_emision: firebase.firestore.FieldValue.serverTimestamp(),
        estado: 'VALIDO'
      });
      return token;
    },

    revokeDocumentToken: async function (token) {
      if (!this.isCloudActive()) return;
      const db = firebase.firestore();
      await db.collection('verificaciones_documentos').doc(token).update({
        estado: 'ANULADO',
        fecha_anulacion: firebase.firestore.FieldValue.serverTimestamp()
      });
    },

    activateDocumentToken: async function (token) {
      if (!this.isCloudActive()) return;
      const db = firebase.firestore();
      await db.collection('verificaciones_documentos').doc(token).update({
        estado: 'VALIDO',
        fecha_reactivacion: firebase.firestore.FieldValue.serverTimestamp()
      });
    },

    getDocumentTokenStatus: async function (token) {
      if (!this.isCloudActive()) return 'VALIDO';
      const db = firebase.firestore();
      const snap = await db.collection('verificaciones_documentos').doc(token).get();
      if (snap.exists) {
        return snap.data().estado || 'VALIDO';
      }
      return 'NO_ENCONTRADO';
    }
  };

  // Exponer globalmente
  window.PosfaceAuth = PosfaceAuth;
  window.PosfaceDB = PosfaceDB;
})();

