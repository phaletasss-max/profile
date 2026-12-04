# Elementos Pendientes y Guía de Honestidad — Portafolio & CV

Este documento recopila todos los datos, evidencias y precisiones pendientes de confirmación para mantener la total honestidad y rigor técnico del portafolio y los currículums generados.

---

## Datos confirmados

- Prácticas en empresa manufacturera reservada: noviembre de 2025 – noviembre de 2026 (confirmado por el titular).
- Proyectos para clientes bajo requerimiento de la empresa: enero – julio de 2026.
- Formación publicada: SENATI CFP Arequipa, 2025 – 2027 (previsto), 4.º ciclo.
- BlackAlpaca CTF 2026: puesto #20, 4,685 puntos, ShadowBytes; certificado en emisión.

---

## 3. Certificado y Evento HBXAC
- [ ] **Nombre oficial del evento**:
  - En el certificado original (`photos/Certificate-HBXAC.png`) el evento figura textualmente como **kBxAc CTF 2026**, realizado el **10 de octubre de 2026**.
  - El certificado fue emitido a nombre de tu handle de competencia: **`unqval1f1ed`** (puesto 277).
  - Acción recomendada: Si la organización de kBxAc permite actualizar el nombre en el certificado para que figure *Manuel Vilcazan Mendoza*, solicitar la reemisión; de lo contrario, se conserva documentado con tu alias.

---

## 4. Imágenes y Certificados de Cisco Networking Academy
- [ ] **Cursos de Cisco Networking Academy**:
  - Se han registrado estrictamente como **Cursos** (nunca certificaciones CCNA), con las fechas correspondientes:
    - *Curso: CCNA: Introducción a las redes* — 18 feb 2026
    - *Curso: Conceptos básicos de hardware de computadora* — 19 feb 2026
    - *Curso: Introducción a la ciencia de datos* — 24 feb 2026
    - *Curso: Introducción al Internet de las Cosas* — 28 feb 2026
    - *Curso: Conceptos básicos de redes* — 28 mar 2026
    - *Curso: Conciencia digital* — 16 abr 2026
    - *Curso: Uso de computadoras y dispositivos móviles* — 23 abr 2026
    - *Curso: Introducción a la ciberseguridad* — 23 may 2026
    - *Insignias de módulo*: System Safeguards, Threat Analysis, Cybersecurity Administration.
  - Acción requerida: Subir las constancias/certificados en formato PNG o PDF a `photos/` cuando estén disponibles y agregar el enlace correspondiente si se desea mostrarlos en el lightbox.

---

## 5. Recaptura limpia de FireCal Global (NASA Space Apps 2026)
- [ ] **Captura de FireCal Global (`photos/sensor_calor.png`)**:
  - Estado actual: La captura actual muestra la ventana de comandos `cmd.exe` flotando sobre el mapa (exponiendo la ruta local `D:\nasa-space-apps-2026\...`) y la barra de tareas de Windows.
  - Acción requerida: Volver a iniciar el proyecto localmente y tomar una captura limpia en pantalla completa (modo F11 del navegador) para reemplazar `photos/sensor_calor.png`.
  - Comando tras reemplazar la imagen:
    ```bash
    python3 scripts/build_translations.py && npm run build:cv
    ```

---

## 6. Revisión Humana de Traducciones
- [ ] **Idiomas asistidos por IA**:
  - Los archivos `pt.json`, `fr.json`, `de.json`, `it.json`, `zh.json`, `ja.json`, `ko.json`, `ru.json` tienen `"_meta": { "machine_translated": true, "reviewed": false }`.
  - Todos los términos técnicos (*CTF, pwn, reversing, SSRF, SQLi, SENATI, Hack The Box, TryHackMe, PortSwigger, etc.*) se conservaron intactos en inglés o en su denominación técnica universal.
  - Acción recomendada: Cuando un hablante nativo revise un idioma, cambiar `"reviewed": true` en su respectivo JSON.

## Publicación prepostulación
- Los nombres de empresa/cliente, sus enlaces identificativos y el segundo WhatsApp se excluyen del contenido activo. Los archivos históricos se conservan; el repositorio y su historial no constituyen un entorno confidencial.
- Red Hat y fecha prevista de graduación: [PENDIENTE].
- LinkedIn personalizado: [PENDIENTE]; se mantiene la URL anterior.
- ES/EN activos; traducciones archivadas fuera del sitio público.

## Revisión de CV y contacto — 4 de diciembre de 2026
- Contactos confirmados por el titular: LinkedIn actual, correo, TryHackMe y HTB; la URL personalizada de LinkedIn queda [PENDIENTE].
- Práctica finalizada: Nov. 2025 – Nov. 2026, empresa del sector manufacturero (nombre reservado).
- HTB Cyber Apocalypse: puesto 133 y 133 retos resueltos junto a AQP-TEAM, confirmados por el titular. El titular indica que el certificado refleja estos datos; el certificado existente se conserva. No se publica puntuación ni total de retos por falta de confirmación.
- BlackAlpaca: captura del marcador final aportada por el titular el 4 de diciembre de 2026: puesto 20, 4,685 puntos, equipo shadowbytes, evento 12–14 de noviembre de 2026. La captura se revisó en el chat; no se ha adjuntado al repositorio.
- Hack the Andes: puesto 3 y 100/100 confirmados por el titular. https://hacktheandes.com/challenges/broken-agent explica que el Top 20 es la tabla pública de postulantes; 100 personas y 30 horas describen el evento general. [PENDIENTE] confirmar nombre de registro del participante del puesto 3, que difiere del nombre completo del CV. Se omite Top 20 del texto visible.
- Privacidad: teléfono excluido de web, fuentes ES/EN activas, bundle y PDFs públicos. La versión privada del CV queda bajo control del titular. Archivos archivados y commits históricos se conservan, no son confidenciales si el repo es público.
