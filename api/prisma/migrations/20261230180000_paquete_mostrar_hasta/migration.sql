-- "Mostrar hasta": el último día que el cliente ve el paquete. Antes se ocultaba con la fecha de fin del viaje.
-- Los paquetes ya cargados toman esa fecha de fin; los que no tienen fechas de viaje, un año desde hoy
ALTER TABLE "paquete_agencia" ADD COLUMN "mostrar_hasta" DATE;
UPDATE "paquete_agencia" SET "mostrar_hasta" = COALESCE("viaje_hasta", CURRENT_DATE + 365);
ALTER TABLE "paquete_agencia" ALTER COLUMN "mostrar_hasta" SET NOT NULL;
