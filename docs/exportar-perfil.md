# Exportar el perfil de SQL al JSON (homologar el seed)

La fuente de verdad es la base SQL de producción, editada desde el panel
admin. Cuando quieras que `backend/src/data/profile.json` refleje ese estado
(respaldo, rollback o reimportación), corre desde la raíz del repo:

```powershell
npm run export:profile
```

Por defecto consulta `http://localhost:3000/api/profile`, así que el backend
debe estar levantado contra SQL Server. Para apuntar a la URL pública:

```powershell
npm run export:profile -- --url https://rjpacheco.tail972651.ts.net
# o con variable de entorno:
$env:PROFILE_API_URL = "https://rjpacheco.tail972651.ts.net"; npm run export:profile
```

Opciones: `--check` reporta conteos y si habría cambios sin escribir;
`--out <ruta>` escribe en otra ruta. El script valida la respuesta antes de
escribir, reporta conteos por colección y avisa si el seed cambió. Revisa el
diff antes de commitear.

## Limitación conocida

El endpoint público `GET /api/profile` filtra los elementos con
`visible: false` y omite `pdfCertifications`, `visits` y `userIds`. Para no
perder datos, el script preserva esos campos y los elementos ocultos desde el
`profile.json` actual, y reporta cuántos preservó. Consecuencia: si un
elemento oculto se borra en SQL, seguirá en el JSON hasta borrarlo a mano.
Las traducciones, la evidencia y los enlaces `skillIds` sí viajan en la
respuesta pública y quedan exportados.
