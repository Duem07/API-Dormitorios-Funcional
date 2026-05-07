import { Router } from 'express';
import { getConnection } from '../db.js';
import sql from 'mssql';

const router = Router();

router.post('/guardar', async (req, res) => {
    const { idDocumento, tipo, firmaBase64 } = req.body;

    // LOGS DE DEBUG para monitorear en la consola de Node.js
    console.log("=== NUEVA PETICIÓN DE FIRMA ===");
    console.log("ID:", idDocumento);
    console.log("Tipo:", tipo);
    console.log("Tamaño string:", firmaBase64 ? firmaBase64.length : "VACÍO");

    if (!idDocumento || !firmaBase64 || !tipo) {
        return res.status(400).json({ success: false, message: 'Faltan datos obligatorios (id, tipo o firma)' });
    }

    try {
        const pool = await getConnection();
        let query = "";

        // Determinamos qué tabla actualizar según el tipo enviado desde la App
        if (tipo === 'REPORTE') {
            query = `
                UPDATE Reportes 
                SET FirmaEstudiante = @Firma, FechaFirma = GETDATE() 
                WHERE IdReporte = @Id
            `;
        } else if (tipo === 'AMONESTACION') {
            query = `
                UPDATE Amonestaciones 
                SET FirmaEstudiante = @Firma, FechaFirma = GETDATE() -- 👈 Fecha añadida
                WHERE IdAmonestacion = @Id
            `;
        } else {
            return res.status(400).json({ success: false, message: 'Tipo de documento no válido' });
        }

        const result = await pool.request()
            .input('Firma', sql.VarChar(sql.MAX), firmaBase64)
            .input('Id', sql.Int, idDocumento)
            .query(query);

        console.log("Filas afectadas en SQL:", result.rowsAffected[0]);

        if (result.rowsAffected[0] > 0) {
            res.json({ success: true, message: `Firma de ${tipo} guardada correctamente` });
        } else {
            console.log(`⚠️ No se encontró el registro en ${tipo} con ID:`, idDocumento);
            res.status(404).json({ success: false, message: 'No se encontró el registro para actualizar' });
        }

    } catch (error) {
        console.error("❌ ERROR EN SQL:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

export default router;