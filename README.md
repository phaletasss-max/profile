# Portafolio — Manuel Vilcazan Mendoza

Estudiante de Ingeniería en Ciberseguridad (4.º ciclo, SENATI). Juego CTFs y también construyo
plataformas, hardware y software que está en producción.

Es un sitio estático de un solo archivo (`index.html`) sin build step, así que Vercel lo despliega tal cual.

## Contenido

- **Ciberseguridad y comunidad:** [Shadowbyt3s](https://shadowbyt3s.vercel.app/) (plataforma de retos CTF), CTFs de Hack The Box en equipo, paths de TryHackMe, Hack the Andes Black Box #01 (49.20% de réplica exacta)
- **Hardware e IoT:** sistema biométrico con ESP32-S3 (N16R8) y AS608 con enclosure impreso en 3D, y red de intercomunicadores ESP32 entre oficina y taller
- **Software empresarial:** sistema de impresión y etiquetado para Godex GE305 y Zebra, con QR y códigos de barras
- **Web en producción:** [crispitex.pe](https://crispitex.pe/), [alsimtex.com](https://www.alsimtex.com/), [camitex-aqp.vercel.app](https://camitex-aqp.vercel.app/)

## Local

Abre `index.html` en el navegador.

## Actualizar contenido y CV

La base está en `i18n/es.json`; `scripts/build_translations.py` contiene las traducciones generales y `i18n/content-updates.json` los datos de contacto, disponibilidad, fechas y nuevos logros por idioma. Los JSON por idioma y `i18n/bundle.js` se regeneran con:

```bash
npm ci
npm run build:translations
npm run build:cv
```

El generador usa Playwright con Edge, Chrome o Chromium y la plantilla `cv-template.html`. Exporta los diez PDF a `cv/Manuel-Vilcazan-CV-<idioma>.pdf`, que es la ruta pública de descarga de este sitio. Las notas de evidencias se mantienen en `EVIDENCE.md`.

## Actualizar participaciones y credenciales

Editar `i18n/portfolio-updates.json` para los tipos de proyecto, eventos actuales/pasados, certificaciones profesionales y estado de ShadowBytes. Mantener los diez idiomas y usar `npm run build:translations` para regenerar JSON y bundle. Para resultados finales, actualizar fase y resultado solo cuando se confirmen; añadir evidencia pública o enlace oficial. No publicar reportes de examen con identificadores personales sin necesidad. Regenerar los CV con `npm run build:cv` cuando corresponda.

### Sincronización automática de CV

Cada cambio de contenido en `i18n/`, plantilla o generador de CV en `main` activa **Synchronize CV PDFs**. Genera los diez PDF desde los JSON publicados, comprueba su contenido y publica los archivos actualizados en `main`. No editar manualmente los PDF. La integración Git de Vercel debe desplegar el commit de sincronización; comprobar su estado tras cada actualización. El flujo también puede ejecutarse manualmente desde GitHub Actions.
