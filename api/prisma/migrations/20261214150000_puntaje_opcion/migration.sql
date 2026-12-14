-- El puntaje con el que el motor de ensamblaje ordenó cada opción (análisis multicriterio, de 0 a 1)
-- y sus dos partes, precio y confort, para que el agente vea por qué quedó en ese lugar.
-- Las opciones que ya existen quedan sin puntaje.

-- AlterTable
ALTER TABLE "opcion" ADD COLUMN     "puntaje" DECIMAL(4,3),
ADD COLUMN     "puntaje_precio" DECIMAL(4,3),
ADD COLUMN     "puntaje_confort" DECIMAL(4,3);
